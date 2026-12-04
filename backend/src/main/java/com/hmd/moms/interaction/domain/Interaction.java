package com.hmd.moms.interaction.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(
        name = "interactions",
        indexes = {
                @Index(name = "idx_interactions_session_occurred_at", columnList = "session_id, occurred_at"),
                @Index(name = "idx_interactions_event_type_occurred_at", columnList = "event_type, occurred_at"),
                @Index(name = "idx_interactions_screen_phase", columnList = "screen, phase")
        }
)
public class Interaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "occurred_at", nullable = false, updatable = false)
    private Instant occurredAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 40, updatable = false)
    private EventType eventType;

    @Column(nullable = false, length = 80, updatable = false)
    private String screen;

    @Column(length = 80, updatable = false)
    private String phase;

    @Column(name = "session_id", nullable = false, updatable = false)
    private UUID sessionId;

    @Column(name = "target_id", length = 120, updatable = false)
    private String targetId;

    @Enumerated(EnumType.STRING)
    @Column(name = "navigation_mode", length = 20, updatable = false)
    private NavigationMode navigationMode;

    protected Interaction() {
    }

    private Interaction(
            UUID sessionId,
            EventType eventType,
            String screen,
            String phase,
            String targetId,
            NavigationMode navigationMode,
            Instant occurredAt
    ) {
        this.sessionId = Objects.requireNonNull(sessionId, "sessionId é obrigatório");
        this.eventType = Objects.requireNonNull(eventType, "eventType é obrigatório");
        this.screen = Objects.requireNonNull(screen, "screen é obrigatório");
        this.phase = phase;
        this.targetId = targetId;
        this.navigationMode = navigationMode;
        this.occurredAt = Objects.requireNonNull(occurredAt, "occurredAt é obrigatório");
    }

    public static Interaction create(
            UUID sessionId,
            EventType eventType,
            String screen,
            String phase,
            String targetId,
            NavigationMode navigationMode,
            Instant occurredAt
    ) {
        return new Interaction(sessionId, eventType, screen, phase, targetId, navigationMode, occurredAt);
    }

    public UUID getId() {
        return id;
    }

    public Instant getOccurredAt() {
        return occurredAt;
    }

    public EventType getEventType() {
        return eventType;
    }

    public String getScreen() {
        return screen;
    }

    public String getPhase() {
        return phase;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public String getTargetId() {
        return targetId;
    }

    public NavigationMode getNavigationMode() {
        return navigationMode;
    }
}
