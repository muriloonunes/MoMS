import {apiFetch} from "@/services/api";
import {CreateInteractionRequest, InteractionResponse} from "@/types/interaction";

export function createInteraction(payload: CreateInteractionRequest): Promise<InteractionResponse> {
    return apiFetch<InteractionResponse>("/api/v1/interactions", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}
