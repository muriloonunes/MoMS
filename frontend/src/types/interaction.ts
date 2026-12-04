export type InteractionEventType =
    | "TRAIL_STARTED"
    | "SECTION_OPENED"
    | "STEP_VIEWED"
    | "GLOSSARY_OPENED"
    | "TRAIL_COMPLETED";

/** Como o visitante navega: trilha guiada (seções em sequência) ou escolha livre de seção. */
export type NavigationMode = "GUIDED" | "FREE";

export interface CreateInteractionRequest {
    sessionId: string;
    eventType: InteractionEventType;
    screen: string;
    phase?: string | null;
    targetId?: string | null;
    navigationMode?: NavigationMode | null;
}

export interface InteractionResponse {
    id: string;
    sessionId: string;
    eventType: InteractionEventType;
    screen: string;
    phase: string | null;
    targetId: string | null;
    navigationMode: NavigationMode | null;
    occurredAt: string;
}

export type TrackInteractionInput = Omit<CreateInteractionRequest, "sessionId">;

/** Estado da sincronização das interações com a API. */
export type TrackerStatus = "ok" | "retrying" | "offline";

export interface CountItem {
    key: string;
    count: number;
}

/** Resumo agregado devolvido por `GET /api/v1/interactions/stats`. */
export interface InteractionStats {
    from: string;
    to: string;
    totalEvents: number;
    distinctSessions: number;
    eventsByType: Record<InteractionEventType, number>;
    sessionsByNavigationMode: Record<string, number>;
    sectionsOpened: CountItem[];
    topSteps: CountItem[];
    topGlossaryTerms: CountItem[];
}
