import {useCallback, useEffect, useState} from "react";
import {ApiError} from "@/services/api";
import {getInteractionStats} from "@/services/interaction-service";
import {InteractionStats} from "@/types/interaction";

const HOUR_MS = 60 * 60 * 1000;

export type StatsState =
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "success"; data: InteractionStats };

/**
 * Carrega o resumo de estatísticas das últimas `periodHours` horas.
 *
 * O estado é derivado da requisição atual (período + tentativa), evitando `setState` dentro do
 * efeito e descartando respostas antigas. Quando já existem dados carregados em tela, novas
 * atualizações ou trocas de período mantêm os dados visíveis com `isRefreshing: true` em vez de
 * desmontar o conteúdo para exibir o spinner de tela inteira.
 */
export function useInteractionStats(
    periodHours: number
): StatsState & { isRefreshing: boolean; reload: () => void } {
    const [attempt, setAttempt] = useState(0);
    const [result, setResult] = useState<{ key: string; state: StatsState } | null>(null);

    const requestKey = `${periodHours}:${attempt}`;

    useEffect(() => {
        const controller = new AbortController();
        let cancelled = false;

        const from = new Date(Date.now() - periodHours * HOUR_MS).toISOString();

        getInteractionStats({from, signal: controller.signal})
            .then((data) => {
                if (!cancelled) setResult({key: requestKey, state: {status: "success", data}});
            })
            .catch((cause: unknown) => {
                if (cancelled) return;
                const message = cause instanceof ApiError
                    ? cause.message
                    : "Não foi possível carregar as estatísticas";
                setResult({key: requestKey, state: {status: "error", message}});
            });

        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [periodHours, requestKey]);

    const reload = useCallback(() => setAttempt((value) => value + 1), []);

    const isPending = result?.key !== requestKey;
    const hasSuccessData = result?.state.status === "success";

    const state: StatsState = !isPending
        ? result.state
        : hasSuccessData
            ? result.state
            : {status: "loading"};

    const isRefreshing = isPending && hasSuccessData;

    return {...state, isRefreshing, reload};
}
