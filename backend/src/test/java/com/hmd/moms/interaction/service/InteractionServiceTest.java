package com.hmd.moms.interaction.service;

import com.hmd.moms.interaction.api.CreateInteractionRequest;
import com.hmd.moms.interaction.api.InteractionResponse;
import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.domain.Interaction;
import com.hmd.moms.interaction.repository.InteractionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InteractionServiceTest {

    private static final Instant FIXED_INSTANT = Instant.parse("2026-12-02T03:00:00Z");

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
        UUID sessionId = UUID.fromString("7d8c2b7f-87bb-4f62-a94b-c75d1cb97a25");
        CreateInteractionRequest request = new CreateInteractionRequest(
                sessionId.toString(),
                EventType.SECTION_OPENED,
                "home",
                null,
                "1"
        );

        when(repository.save(any(Interaction.class))).thenAnswer(invocation -> invocation.getArgument(0));

        InteractionResponse response = service.register(request);

        ArgumentCaptor<Interaction> interactionCaptor = ArgumentCaptor.forClass(Interaction.class);
        verify(repository).save(interactionCaptor.capture());
        Interaction savedInteraction = interactionCaptor.getValue();

        assertEquals(sessionId, savedInteraction.getSessionId());
        assertEquals(EventType.SECTION_OPENED, savedInteraction.getEventType());
        assertEquals("home", savedInteraction.getScreen());
        assertNull(savedInteraction.getPhase());
        assertEquals("1", savedInteraction.getTargetId());
        assertEquals(FIXED_INSTANT, savedInteraction.getOccurredAt());

        assertEquals(sessionId, response.sessionId());
        assertEquals(EventType.SECTION_OPENED, response.eventType());
        assertEquals("home", response.screen());
        assertNull(response.phase());
        assertEquals("1", response.targetId());
        assertEquals(FIXED_INSTANT, response.occurredAt());
    }
}
