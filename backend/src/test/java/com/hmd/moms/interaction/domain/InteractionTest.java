package com.hmd.moms.interaction.domain;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * Testes unitários da entidade {@link Interaction}.
 */
class InteractionTest {

    private static final UUID SESSION_ID =
            UUID.fromString("7d8c2b7f-87bb-4f62-a94b-c75d1cb97a25");
    private static final Instant OCCURRED_AT =
            Instant.parse("2026-12-02T03:00:00Z");

    @Test
    void deveCriarInteracaoComTodosOsCamposInformados() {
        Interaction interaction = Interaction.create(
                SESSION_ID, EventType.STEP_VIEWED, "era", "story", "1:1.1",
                NavigationMode.GUIDED, OCCURRED_AT);

        assertEquals(SESSION_ID, interaction.getSessionId());
        assertEquals(EventType.STEP_VIEWED, interaction.getEventType());
        assertEquals("era", interaction.getScreen());
        assertEquals("story", interaction.getPhase());
        assertEquals("1:1.1", interaction.getTargetId());
        assertEquals(NavigationMode.GUIDED, interaction.getNavigationMode());
        assertEquals(OCCURRED_AT, interaction.getOccurredAt());
    }

    @Test
    void devePermitirFaseAlvoEModoDeNavegacaoAusentes() {
        Interaction interaction = Interaction.create(
                SESSION_ID, EventType.TRAIL_STARTED, "home",
                null, null, null, OCCURRED_AT);

        assertNull(interaction.getPhase());
        assertNull(interaction.getTargetId());
        assertNull(interaction.getNavigationMode());
    }

    @Test
    void naoDevePermitirCamposObrigatoriosNulos() {
        NullPointerException semSessao = assertThrows(
                NullPointerException.class,
                () -> Interaction.create(
                        null, EventType.STEP_VIEWED, "era",
                        null, null, null, OCCURRED_AT));
        NullPointerException semTipo = assertThrows(
                NullPointerException.class,
                () -> Interaction.create(
                        SESSION_ID, null, "era", null, null, null, OCCURRED_AT));
        NullPointerException semTela = assertThrows(
                NullPointerException.class,
                () -> Interaction.create(
                        SESSION_ID, EventType.STEP_VIEWED, null,
                        null, null, null, OCCURRED_AT));

        assertEquals("sessionId é obrigatório", semSessao.getMessage());
        assertEquals("eventType é obrigatório", semTipo.getMessage());
        assertEquals("screen é obrigatório", semTela.getMessage());
    }
}
