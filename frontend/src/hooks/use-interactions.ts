import {useCallback, useSyncExternalStore} from "react";
import {
    getOfflineEpisode,
    getTrackerStatus,
    subscribeTracker,
    trackInteraction,
} from "@/services/interaction-tracker";
import {NavigationMode, TrackerStatus, TrackInteractionInput} from "@/types/interaction";

/**
 * Acesso ao registro de interações.
 *
 * @param defaultMode modo de navegação aplicado a todo evento que não informe o seu próprio.
 */
export function useInteractions(defaultMode?: NavigationMode) {
    const sendInteraction = useCallback(
        (input: TrackInteractionInput) => {
            trackInteraction({
                ...input,
                navigationMode: input.navigationMode ?? defaultMode ?? null,
            });
        },
        [defaultMode],
    );

    return {sendInteraction};
}

/** Estado atual da sincronização das interações com a API (`ok`, `retrying` ou `offline`). */
export function useTrackerStatus(): TrackerStatus {
    return useSyncExternalStore(subscribeTracker, getTrackerStatus, getTrackerStatus);
}

/** Contador incremental de episódios `offline`, usado para controlar reexibição do aviso de conexão. */
export function useOfflineEpisode(): number {
    return useSyncExternalStore(subscribeTracker, getOfflineEpisode, getOfflineEpisode);
}
