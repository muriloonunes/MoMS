package com.hmd.moms.interaction.api;

import com.hmd.moms.interaction.domain.EventType;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Testes unitários das regras de validação de entrada de {@link CreateInteractionRequest}:
 * só JUnit e o validador do Bean Validation, sem Spring, MockMvc ou mocks.
 */
class CreateInteractionRequestValidationTest {

    private static final String SESSION_ID = "7d8c2b7f-87bb-4f62-a94b-c75d1cb97a25";

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void criarValidador() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void fecharValidador() {
        factory.close();
    }

    private static Set<String> camposInvalidos(CreateInteractionRequest request) {
        return validator.validate(request).stream()
                .map(ConstraintViolation::getPropertyPath)
                .map(Object::toString)
                .collect(Collectors.toSet());
    }

    @Test
    void deveAceitarRequisicaoValida() {
        CreateInteractionRequest request = new CreateInteractionRequest(
                SESSION_ID, EventType.STEP_VIEWED, "era", "story", "1:1.1", null);

        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void deveRejeitarSessionIdQueNaoEUmUuid() {
        CreateInteractionRequest request = new CreateInteractionRequest(
                "nao-e-um-uuid", EventType.STEP_VIEWED, "era", null, null, null);

        assertEquals(Set.of("sessionId"), camposInvalidos(request));
    }

    @Test
    void deveRejeitarCamposObrigatoriosAusentesOuEmBranco() {
        CreateInteractionRequest request = new CreateInteractionRequest(
                SESSION_ID, null, "   ", null, null, null);

        assertEquals(Set.of("eventType", "screen"), camposInvalidos(request));
    }

    @Test
    void deveRejeitarCamposAcimaDoTamanhoMaximo() {
        CreateInteractionRequest request = new CreateInteractionRequest(
                SESSION_ID, EventType.GLOSSARY_OPENED, "x".repeat(81), "y".repeat(81), "z".repeat(121), null);

        assertEquals(Set.of("screen", "phase", "targetId"), camposInvalidos(request));
    }
}
