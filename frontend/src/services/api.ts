import {Platform} from "react-native";
import Constants from "expo-constants";

const getBaseUrl = (): string => {
    const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
    if (configuredUrl) {
        return `${configuredUrl.replace(/\/+$/, '')}`;
    }

    const hostUri = Constants.expoConfig?.hostUri;
    if (hostUri && Platform.OS !== 'web') {
        const ip = hostUri.split(':')[0];
        if (!ip.includes('exp.direct') && !ip.includes('ngrok')) {
            return `http://${ip}:8080`;
        }
    }

    const localHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
    return `http://${localHost}:8080`;
};

export const API_BASE_URL = getBaseUrl();

/** Tempo máximo de espera por uma resposta da API. */
export const DEFAULT_TIMEOUT_MS = 5000;

const MSG_SERVER_ERROR = "O servidor está indisponível no momento. Tente novamente em instantes";
const MSG_NETWORK = "Não foi possível conectar à API do MoMS";
const MSG_TIMEOUT = "A API demorou demais para responder";

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status?: number,
        public readonly details?: unknown,
    ) {
        super(message);
        this.name = "ApiError";
    }

    /**
     * Vale a pena tentar de novo? Falha de rede/timeout (sem status), 5xx, 408 e 429 são transitórias.
     * Os demais 4xx indicam requisição inválida: repetir nunca resolve.
     */
    get isRetryable(): boolean {
        return this.status === undefined
            || this.status >= 500
            || this.status === 408
            || this.status === 429;
    }
}

async function parseJson(response: Response): Promise<unknown> {
    const text = await response.text();
    if (!text) return null;

    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

/**
 * Mensagem exibível ao usuário. Em erros 5xx ignora o corpo da resposta e usa um texto fixo:
 * detalhes internos do servidor nunca devem chegar à interface.
 */
function getErrorMessage(status: number, body: unknown): string {
    if (status >= 500) {
        return MSG_SERVER_ERROR;
    }

    if (body && typeof body === "object" && "message" in body) {
        const message = (body as { message?: unknown }).message;
        if (typeof message === "string" && message.trim()) {
            return message;
        }
    }

    return `A API retornou o status ${status}`;
}

export async function apiFetch<T>(
    path: string,
    init: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
    const {timeoutMs = DEFAULT_TIMEOUT_MS, ...requestInit} = init;

    const headers = new Headers(requestInit.headers);
    headers.set("Accept", "application/json");

    if (requestInit.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    // O timeout sempre vale; um `signal` externo (ex.: componente desmontado) também cancela a requisição.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const externalSignal = requestInit.signal ?? undefined;
    const abortFromOutside = () => controller.abort();
    if (externalSignal?.aborted) {
        controller.abort();
    } else {
        externalSignal?.addEventListener("abort", abortFromOutside);
    }

    console.log("API_BASE_URL", `${API_BASE_URL}${path}`);

    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...requestInit,
            headers,
            signal: controller.signal,
        });
    } catch (cause) {
        const aborted = cause instanceof Error && cause.name === "AbortError";
        throw new ApiError(aborted ? MSG_TIMEOUT : MSG_NETWORK);
    } finally {
        clearTimeout(timeoutId);
        externalSignal?.removeEventListener("abort", abortFromOutside);
    }

    const body = await parseJson(response);

    if (!response.ok) {
        throw new ApiError(getErrorMessage(response.status, body), response.status, body);
    }

    return body as T;
}
