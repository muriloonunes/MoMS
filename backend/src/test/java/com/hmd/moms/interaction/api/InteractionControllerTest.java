package com.hmd.moms.interaction.api;

import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.domain.NavigationMode;
import com.hmd.moms.interaction.service.InteractionService;
import com.hmd.moms.shared.exception.GlobalExceptionHandler;
import com.hmd.moms.shared.exception.ResourceNotFoundException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import java.time.Instant;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class InteractionControllerTest {

    private static final String BASE = "/api/v1/interactions";
    private static final String SEGREDO = "senha-do-banco-vazada";

    @Mock
    private InteractionService service;

    private LocalValidatorFactoryBean validator;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();

        mockMvc = MockMvcBuilders
                .standaloneSetup(new InteractionController(service))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @AfterEach
    void tearDown() {
        validator.close();
    }

    @Test
    void deveRetornar201ComLocationQuandoInteracaoForValida() throws Exception {
        UUID id = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        when(service.register(any())).thenReturn(new InteractionResponse(
                id, sessionId, EventType.TRAIL_STARTED, "home", "intro", "guided-trail",
                NavigationMode.GUIDED, Instant.parse("2026-12-02T03:00:00Z")));

        String payload = """
                {"sessionId": "%s", "eventType": "TRAIL_STARTED", "screen": "home",
                 "phase": "intro", "targetId": "guided-trail", "navigationMode": "GUIDED"}
                """.formatted(sessionId);

        mockMvc.perform(post(BASE).contentType(MediaType.APPLICATION_JSON).content(payload))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString(BASE + "/" + id)))
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.navigationMode").value("GUIDED"));
    }

    @Test
    void deveRetornar400QuandoSessionIdForInvalido() throws Exception {
        String payload = """
                {"sessionId": "sessao-invalida", "eventType": "SECTION_OPENED", "screen": "home",
                 "phase": null, "targetId": "1"}
                """;

        mockMvc.perform(post(BASE).contentType(MediaType.APPLICATION_JSON).content(payload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("sessionId"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("sessionId deve ser um UUID válido"));

        verifyNoInteractions(service);
    }

    @Test
    void deveRetornar400QuandoEventTypeNaoExiste() throws Exception {
        String payload = """
                {"sessionId": "%s", "eventType": "EVENTO_INEXISTENTE", "screen": "home"}
                """.formatted(UUID.randomUUID());

        mockMvc.perform(post(BASE).contentType(MediaType.APPLICATION_JSON).content(payload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("JSON malformado ou valor incompatível com o formato esperado"));

        verifyNoInteractions(service);
    }

    @Test
    void deveRetornar404QuandoInteracaoNaoExiste() throws Exception {
        UUID id = UUID.randomUUID();
        when(service.findById(id)).thenThrow(new ResourceNotFoundException("Interação não encontrada"));

        mockMvc.perform(get(BASE + "/" + id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Interação não encontrada"));
    }

    @Test
    void deveRetornar405QuandoMetodoNaoForPermitido() throws Exception {
        mockMvc.perform(delete(BASE))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405))
                .andExpect(jsonPath("$.path").value(BASE));
    }

    @Test
    void deveRetornar415QuandoContentTypeNaoForJson() throws Exception {
        mockMvc.perform(post(BASE).contentType(MediaType.TEXT_PLAIN).content("oi"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.status").value(415));
    }

    @Test
    void deveRetornar500SemVazarDetalhesInternosQuandoOcorrerErroInesperado() throws Exception {
        when(service.findById(any())).thenThrow(new IllegalStateException(SEGREDO));

        mockMvc.perform(get(BASE + "/" + UUID.randomUUID()))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message").value("Erro interno do servidor. Tente novamente mais tarde"))
                .andExpect(jsonPath("$.stackTrace").doesNotExist())
                .andExpect(jsonPath("$.trace").doesNotExist())
                .andExpect(content().string(not(containsString(SEGREDO))))
                .andExpect(content().string(not(containsString("IllegalStateException"))))
                .andExpect(content().string(not(containsString("com.hmd"))));
    }

    @Test
    void deveRetornar503SemVazarDetalhesQuandoBancoEstiverIndisponivel() throws Exception {
        when(service.findById(any())).thenThrow(new DataAccessResourceFailureException(SEGREDO));

        mockMvc.perform(get(BASE + "/" + UUID.randomUUID()))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503))
                .andExpect(content().string(not(containsString(SEGREDO))));
    }

    @Test
    void deveRetornar503QuandoNaoForPossivelAbrirTransacaoPorFaltaDeConexao() throws Exception {
        when(service.findById(any())).thenThrow(new CannotCreateTransactionException(SEGREDO));

        mockMvc.perform(get(BASE + "/" + UUID.randomUUID()))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503))
                .andExpect(content().string(not(containsString(SEGREDO))));
    }

    @Test
    void deveRetornar400QuandoParametroDeConsultaTiverFormatoInvalido() throws Exception {
        mockMvc.perform(get(BASE).param("sessionId", "xyz"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("sessionId"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("formato inválido"));

        verifyNoInteractions(service);
    }
}
