import * as Crypto from "expo-crypto";

let currentSessionId: string | null = null;

export function getSessionId(): string {
    if (!currentSessionId) {
        currentSessionId = Crypto.randomUUID();
    }

    return currentSessionId;
}
