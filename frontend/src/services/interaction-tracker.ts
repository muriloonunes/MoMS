import {AppState} from "react-native";
import {ApiError} from "@/services/api";
import {createInteraction} from "@/services/interaction-service";
import {TrackerStatus, TrackInteractionInput} from "@/types/interaction";
import {getSessionId} from "@/utils/session";

/**
 * Cliente único de envio das interações do visitante à API.
 *
 * Telemetria nunca pode atrapalhar a leitura do museu, então o envio é assíncrono e tolerante a falhas:
 * - os eventos entram numa fila em memória (limite de {@link MAX_QUEUE}; ao estourar, descarta os mais antigos);
 * - falhas transitórias (rede, timeout, 5xx) mantêm o evento na fila e reagendam o envio com backoff
 *   exponencial (1 s, 2 s, 4 s... até 30 s);
 * - falhas definitivas (4xx) descartam o evento, pois repetir nunca resolve;
 * - ao voltar para o primeiro plano o app tenta enviar a fila imediatamente.
 *
 * O estado ({@link TrackerStatus}) pode ser observado por {@link subscribeTracker} para avisar o usuário.
 */

const MAX_QUEUE = 200;
const BACKOFF_BASE_MS = 1000;
const BACKOFF_MAX_MS = 30000;
/** Entra em estado `offline` já na 1ª falha transitória (o backoff exponencial segue retentando em segundo plano). */
const OFFLINE_AFTER_FAILURES = 1;

interface QueuedEvent {
    payload: Parameters<typeof createInteraction>[0];
}

let queue: QueuedEvent[] = [];
let isFlushing = false;
let consecutiveFailures = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let status: TrackerStatus = "ok";
let offlineEpisode = 0;
let appStateHooked = false;

const listeners = new Set<() => void>();

function setStatus(next: TrackerStatus) {
    if (status === next) return;
    if (next === "offline") {
        offlineEpisode += 1;
    }
    status = next;
    listeners.forEach((listener) => listener());
}

export function subscribeTracker(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function getTrackerStatus(): TrackerStatus {
    return status;
}

/** Incrementado a cada nova transição para o estado `offline` (permite dispensar o aviso sem reexibi-lo na mesma queda). */
export function getOfflineEpisode(): number {
    return offlineEpisode;
}

function hookAppState() {
    if (appStateHooked) return;
    appStateHooked = true;

    AppState.addEventListener("change", (state) => {
        if (state === "active" && queue.length > 0) {
            void flush();
        }
    });
}

function scheduleRetry() {
    if (retryTimer) return;

    const delay = Math.min(BACKOFF_BASE_MS * 2 ** (consecutiveFailures - 1), BACKOFF_MAX_MS);
    retryTimer = setTimeout(() => {
        retryTimer = null;
        void flush();
    }, delay);
}

async function flush(): Promise<void> {
    if (isFlushing) return;
    isFlushing = true;

    try {
        while (queue.length > 0) {
            const next = queue[0];

            try {
                await createInteraction(next.payload);
                queue.shift();
                consecutiveFailures = 0;
            } catch (cause) {
                if (cause instanceof ApiError && !cause.isRetryable) {
                    // Requisição rejeitada pela API (4xx): reenviar não adianta.
                    console.warn("[tracker] evento descartado:", cause.message);
                    queue.shift();
                    continue;
                }

                consecutiveFailures += 1;
                setStatus(consecutiveFailures >= OFFLINE_AFTER_FAILURES ? "offline" : "retrying");
                scheduleRetry();
                return;
            }
        }

        setStatus("ok");
    } finally {
        isFlushing = false;
    }
}

/**
 * Registra uma interação. Retorna imediatamente; o envio e as novas tentativas acontecem em segundo plano.
 * O `sessionId` é fixado agora, e não no momento do envio, para o evento manter a sessão em que ocorreu.
 */
export function trackInteraction(input: TrackInteractionInput): void {
    hookAppState();

    queue.push({payload: {...input, sessionId: getSessionId()}});
    if (queue.length > MAX_QUEUE) {
        queue = queue.slice(queue.length - MAX_QUEUE);
    }

    void flush();
}
