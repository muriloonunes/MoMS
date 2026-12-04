import {apiFetch} from "@/services/api";
import {CreateInteractionRequest, InteractionResponse, InteractionStats} from "@/types/interaction";

const BASE_PATH = "/api/v1/interactions";

export function createInteraction(payload: CreateInteractionRequest): Promise<InteractionResponse> {
    return apiFetch<InteractionResponse>(BASE_PATH, {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

/**
 * Resumo agregado das interações. Sem `to`, a API usa o instante atual.
 * A resposta é sempre pequena: contém totais e rankings limitados, nunca registros individuais.
 */
export function getInteractionStats(
    params: { from?: string; to?: string; signal?: AbortSignal } = {},
): Promise<InteractionStats> {
    const query = new URLSearchParams();
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);

    const suffix = query.size > 0 ? `?${query.toString()}` : "";
    return apiFetch<InteractionStats>(`${BASE_PATH}/stats${suffix}`, {signal: params.signal});
}
