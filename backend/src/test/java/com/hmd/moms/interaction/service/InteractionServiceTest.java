package com.hmd.moms.interaction.service;

import com.hmd.moms.interaction.api.CreateInteractionRequest;
import com.hmd.moms.interaction.api.InteractionResponse;
import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.domain.Interaction;
import com.hmd.moms.interaction.domain.NavigationMode;
import com.hmd.moms.interaction.repository.InteractionRepository;
import com.hmd.moms.shared.exception.InvalidQueryException;
import com.hmd.moms.shared.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InteractionServiceTest {

    private static final Instant FIXED_INSTANT = Instant.parse("2026-12-02T03:00:00Z");
    private static final UUID SESSION_ID = UUID.fromString("7d8c2b7f-87bb-4f62-a94b-c75d1cb97a25");

    @Mock
    private InteractionRepository repository;

    private InteractionService service;

    @BeforeEach
    void setUp() {
        service = new InteractionService(
                repository,
                Clock.fixed(FIXED_INSTANT, ZoneOffset.UTC)
        );
    }

    @Test
    void deveRegistrarInteracaoComDataDefinidaPeloServidor() {
        CreateInteractionRequest request = new CreateInteractionRequest(
                SESSION_ID.toString(),
                EventType.SECTION_OPENED,
                "home",
                null,
                "1",
                NavigationMode.GUIDED
        );

        when(repository.save(any(Interaction.class))).thenAnswer(invocation -> invocation.getArgument(0));

        InteractionResponse response = service.register(request);

        Interaction saved = captureSaved();

        assertEquals(SESSION_ID, saved.getSessionId());
        assertEquals(EventType.SECTION_OPENED, saved.getEventType());
        assertEquals("home", saved.getScreen());
        assertNull(saved.getPhase());
        assertEquals("1", saved.getTargetId());
        assertEquals(NavigationMode.GUIDED, saved.getNavigationMode());
        assertEquals(FIXED_INSTANT, saved.getOccurredAt());

        assertEquals(SESSION_ID, response.sessionId());
        assertEquals(EventType.SECTION_OPENED, response.eventType());
        assertEquals(NavigationMode.GUIDED, response.navigationMode());
        assertEquals(FIXED_INSTANT, response.occurredAt());
    }

    @Test
    void deveNormalizarCamposTextuaisAntesDeGravar() {
        CreateInteractionRequest request = new CreateInteractionRequest(
                SESSION_ID.toString(),
                EventType.GLOSSARY_OPENED,
                "  era  ",
                "   ",
                "  1:bombe  ",
                null
        );

        when(repository.save(any(Interaction.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.register(request);

        Interaction saved = captureSaved();
        assertEquals("era", saved.getScreen());
        assertNull(saved.getPhase(), "phase em branco deve virar null");
        assertEquals("1:bombe", saved.getTargetId());
        assertNull(saved.getNavigationMode());
    }

    @Test
    void deveRejeitarPeriodoInvertidoNaBusca() {
        Instant from = Instant.parse("2026-12-02T00:00:00Z");
        Instant to = Instant.parse("2026-12-01T00:00:00Z");

        InvalidQueryException exception = assertThrows(InvalidQueryException.class, () ->
                service.search(null, null, null, null, null, from, to, PageRequest.of(0, 20)));

        assertEquals("from deve ser anterior ou igual a to", exception.getMessage());
        verifyNoInteractions(repository);
    }

    @Test
    void deveRejeitarTamanhoDePaginaAcimaDoLimite() {
        InvalidQueryException exception = assertThrows(InvalidQueryException.class, () ->
                service.search(null, null, null, null, null, null, null, PageRequest.of(0, 101)));

        assertEquals("size deve ser no máximo 100", exception.getMessage());
        verifyNoInteractions(repository);
    }

    @Test
    @SuppressWarnings("unchecked")
    void deveSempreOrdenarBuscaDaInteracaoMaisRecenteParaAMaisAntiga() {
        when(repository.findAll(any(Specification.class), any(PageRequest.class)))
                .thenReturn(new PageImpl<>(List.of()));

        // o cliente tenta impor uma ordenação crescente por outro campo, deve ser ignorada
        service.search(null, null, null, null, null, null, null,
                PageRequest.of(2, 50, Sort.by(Sort.Direction.ASC, "screen")));

        ArgumentCaptor<PageRequest> captor = ArgumentCaptor.forClass(PageRequest.class);
        verify(repository).findAll(any(Specification.class), captor.capture());

        PageRequest used = captor.getValue();
        assertEquals(2, used.getPageNumber());
        assertEquals(50, used.getPageSize());
        assertEquals(Sort.by(Sort.Direction.DESC, "occurredAt"), used.getSort());
    }

    @Test
    void deveLancarNaoEncontradoQuandoInteracaoNaoExiste() {
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.findById(id));
    }

    @Test
    void naoDeveGravarQuandoRegistroFalhaAntesDeChegarAoRepositorio() {
        CreateInteractionRequest request = new CreateInteractionRequest(
                "nao-e-uuid", EventType.STEP_VIEWED, "era", null, null, null);

        assertThrows(IllegalArgumentException.class, () -> service.register(request));
        verify(repository, never()).save(any());
    }

    private Interaction captureSaved() {
        ArgumentCaptor<Interaction> captor = ArgumentCaptor.forClass(Interaction.class);
        verify(repository).save(captor.capture());
        return captor.getValue();
    }
}
