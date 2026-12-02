import {useCallback, useEffect, useRef, useState} from "react";
import {ApiError} from "@/services/api";
import {createInteraction} from "@/services/interaction-service";
import {InteractionResponse, TrackInteractionInput} from "@/types/interaction";
import {getSessionId} from "@/utils/session";

export function useInteractions() {
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [lastInteraction, setLastInteraction] = useState<InteractionResponse | null>(null);
    const isMountedRef = useRef(true);

    useEffect(() => {
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    const sendInteraction = useCallback(async (input: TrackInteractionInput) => {
        if (isMountedRef.current) {
            setIsSending(true);
            setError(null);
        }

        try {
            const response = await createInteraction({
                ...input,
                sessionId: getSessionId(),
            });

            if (isMountedRef.current) {
                setLastInteraction(response);
            }

            return response;
        } catch (cause) {
            if (isMountedRef.current) {
                const message = cause instanceof ApiError
                    ? cause.message
                    : "Não foi possível registrar a interação";
                setError(message);
            }

            return null;
        } finally {
            if (isMountedRef.current) {
                setIsSending(false);
            }
        }
    }, []);

    const clearError = useCallback(() => {
        setError(null);
    }, []);

    return {
        sendInteraction,
        isSending,
        error,
        lastInteraction,
        clearError,
    };
}
