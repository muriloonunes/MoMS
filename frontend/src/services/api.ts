import {Platform} from "react-native";

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const defaultApiUrl = Platform.OS === "android"
    ? "http://10.0.2.2:8080"
    : "http://localhost:8080";

export const API_BASE_URL = (configuredApiUrl || defaultApiUrl).replace(/\/+$/, "");

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status?: number,
        public readonly details?: unknown,
    ) {
        super(message);
        this.name = "ApiError";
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

function getErrorMessage(body: unknown, fallback: string): string {
    if (body && typeof body === "object" && "message" in body) {
        const message = (body as { message?: unknown }).message;
        if (typeof message === "string" && message.trim()) {
            return message;
        }
    }

    return fallback;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");

    if (init.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            ...init,
            headers,
        });
    } catch {
        throw new ApiError("Não foi possível conectar à API do MoMS");
    }

    const body = await parseJson(response);

    if (!response.ok) {
        throw new ApiError(
            getErrorMessage(body, `A API retornou o status ${response.status}`),
            response.status,
            body,
        );
    }

    return body as T;
}
