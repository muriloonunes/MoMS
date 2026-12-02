CREATE TABLE interactions (
    id UUID NOT NULL PRIMARY KEY,
    occurred_at TIMESTAMPTZ NOT NULL,
    event_type VARCHAR(40) NOT NULL,
    screen VARCHAR(80) NOT NULL,
    phase VARCHAR(80),
    session_id UUID NOT NULL,
    target_id VARCHAR(120),

    CONSTRAINT interactions_event_type_check CHECK (
        event_type IN (
            'TRAIL_STARTED',
            'SECTION_OPENED',
            'STEP_VIEWED',
            'GLOSSARY_OPENED',
            'TRAIL_COMPLETED'
        )
    )
);

CREATE INDEX idx_interactions_session_occurred_at
    ON interactions (session_id, occurred_at);

CREATE INDEX idx_interactions_event_type_occurred_at
    ON interactions (event_type, occurred_at);

CREATE INDEX idx_interactions_screen_phase
    ON interactions (screen, phase);
