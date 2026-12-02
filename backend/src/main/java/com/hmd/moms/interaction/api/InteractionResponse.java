package com.hmd.moms.interaction.api;

import com.hmd.moms.interaction.domain.EventType;
import com.hmd.moms.interaction.domain.Interaction;

import java.time.Instant;
import java.util.UUID;

public record InteractionResponse(
        UUID id,
        UUID sessionId,
        EventType eventType,
        String screen,
        String phase,
        String targetId,
        Instant occurredAt
) {
    public static InteractionResponse from(Interaction interaction) {
        return new InteractionResponse(
                interaction.getId(),
                interaction.getSessionId(),
                interaction.getEventType(),
                interaction.getScreen(),
                interaction.getPhase(),
                interaction.getTargetId(),
                interaction.getOccurredAt()
        );
    }
}
