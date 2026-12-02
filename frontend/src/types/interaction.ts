export type InteractionEventType =
    | "TRAIL_STARTED"
    | "SECTION_OPENED"
    | "STEP_VIEWED"
    | "GLOSSARY_OPENED"
    | "TRAIL_COMPLETED";

export interface CreateInteractionRequest {
    sessionId: string;
    eventType: InteractionEventType;
    screen: string;
    phase?: string | null;
    targetId?: string | null;
}

export interface InteractionResponse {
    id: string;
    sessionId: string;
    eventType: InteractionEventType;
    screen: string;
    phase: string | null;
    targetId: string | null;
    occurredAt: string;
}

export type TrackInteractionInput = Omit<CreateInteractionRequest, "sessionId">;
