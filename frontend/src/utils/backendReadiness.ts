export type ConnectionState = "checking" | "connecting" | "backend-ready" | "runtime-initializing" | "runtime-ready" | "unavailable" | "failed";
export class ReadinessError extends Error {
  constructor(message: string, readonly retryable = true) { super(message); }
}
type ReadyPayload = { status: string; code?: string; message?: string; languages?: string[] };
type Flight = { controller: AbortController; users: number; promise: Promise<void>; listeners: Set<(state: ConnectionState) => void>; state: ConnectionState };
const aborted = () => new DOMException("Waiting cancelled.", "AbortError");

export class BackendReadiness {
  private cache = new Map<string, number>();
  private flights = new Map<string, Flight>();
  constructor(private readonly baseUrl: string, private readonly fetcher = fetch,
    private readonly deadlineMs = 15_000, private readonly backoffMs = 1_000) {}

  invalidate() {
    this.cache.clear();
    for (const flight of this.flights.values()) flight.controller.abort();
    this.flights.clear();
  }

  async ensure(language: string, signal?: AbortSignal, onState?: (state: ConnectionState) => void) {
    if (signal?.aborted) throw aborted();
    if ((this.cache.get(language) ?? 0) > Date.now()) { onState?.("runtime-ready"); return; }
    onState?.("checking");
    let flight = this.flights.get(language);
    if (!flight) {
      const controller = new AbortController();
      flight = { controller, users: 0, promise: Promise.resolve(), listeners: new Set(), state: "checking" };
      const created = flight;
      created.promise = this.probe(language, controller.signal, state => {
        created.state = state;
        for (const listener of created.listeners) listener(state);
      }).finally(() => {
        if (this.flights.get(language) === created) this.flights.delete(language);
      });
      this.flights.set(language, created);
    }
    flight.users++;
    const active = flight;
    if (onState) active.listeners.add(onState);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancel: () => void = () => {};
    try {
      timer = setTimeout(() => { if (active.state === "checking") onState?.("connecting"); }, 800);
      await Promise.race([active.promise, new Promise<never>((_, reject) => {
        cancel = () => reject(aborted());
        signal?.addEventListener("abort", cancel, { once: true });
      })]);
      onState?.("runtime-ready");
    } catch (error) {
      if (!signal?.aborted) onState?.(error instanceof ReadinessError && !error.retryable ? "unavailable" : "failed");
      throw error;
    } finally {
      clearTimeout(timer);
      if (onState) active.listeners.delete(onState);
      signal?.removeEventListener("abort", cancel);
      active.users--;
      if (active.users === 0 && this.flights.get(language) === active) {
        active.controller.abort();
        this.flights.delete(language);
      }
    }
  }

  private async probe(language: string, signal: AbortSignal, onState: (state: ConnectionState) => void) {
    let lastError: unknown;
    for (let attempt = 0; attempt < 5; attempt++) {
      if (signal.aborted) throw aborted();
      const controller = new AbortController();
      const cancel = () => controller.abort();
      signal.addEventListener("abort", cancel, { once: true });
      const timer = setTimeout(cancel, this.deadlineMs);
      try {
        const response = await this.fetcher(`${this.baseUrl}/ready?language=${encodeURIComponent(language)}`, {
          signal: controller.signal, headers: { Accept: "application/json" }, cache: "no-store",
        });
        if ([400, 401, 403, 404, 429].includes(response.status)) {
          throw new ReadinessError(response.status === 429 ? "The service is busy. Please wait before retrying." : "The execution service configuration needs attention. Please try again later.", false);
        }
        if (!response.headers.get("content-type")?.includes("application/json")) throw new ReadinessError("The backend is temporarily unavailable. It may still be starting.");
        const payload = await response.json() as ReadyPayload;
        onState("backend-ready");
        if (["EXECUTION_DISABLED", "RUNTIME_UNAVAILABLE"].includes(payload.code ?? "")) throw new ReadinessError(payload.message ?? "Runtime unavailable.", false);
        if (!response.ok || payload.status !== "ready" || !Array.isArray(payload.languages) || !payload.languages.includes(language)) {
          onState("runtime-initializing");
          throw new ReadinessError("The runtime is not ready yet. Please retry shortly.");
        }
        if (signal.aborted) throw aborted();
        this.cache.set(language, Date.now() + 10_000);
        return;
      } catch (error) {
        if (signal.aborted) throw aborted();
        if (error instanceof ReadinessError && !error.retryable) throw error;
        lastError = error;
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
      }
      if (attempt < 4) await new Promise<void>((resolve, reject) => {
        const cancelWait = () => { clearTimeout(wait); signal.removeEventListener("abort", cancelWait); reject(aborted()); };
        const wait = setTimeout(() => { signal.removeEventListener("abort", cancelWait); resolve(); }, this.backoffMs * 2 ** attempt * (0.75 + Math.random() * 0.5));
        signal.addEventListener("abort", cancelWait, { once: true });
        if (signal.aborted) cancelWait();
      });
    }
    throw new ReadinessError(lastError instanceof ReadinessError ? lastError.message : "Unable to connect to the execution service. Check your connection and retry. Your code is unchanged.");
  }
}
