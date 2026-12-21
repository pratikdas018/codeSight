interface QueueTask {
  enqueuedAt: number;
  run: (queueTimeMs: number) => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  signal?: AbortSignal;
  cancel?: () => void;
}

export class ExecutionQueueFullError extends Error {
  readonly code = "EXECUTION_QUEUE_FULL";

  constructor() {
    super("Execution queue is full. Please wait a moment and try again.");
    this.name = "ExecutionQueueFullError";
  }
}

export class ExecutionQueue {
  private readonly pending: QueueTask[] = [];
  private activeCount = 0;

  constructor(
    private readonly concurrency: number,
    private readonly depthLimit: number,
  ) {}

  getConcurrency() {
    return this.concurrency;
  }

  getDepthLimit() {
    return this.depthLimit;
  }

  getDepth() {
    return this.pending.length;
  }

  async enqueue<T>(run: (queueTimeMs: number) => Promise<T>, signal?: AbortSignal): Promise<T> {
    signal?.throwIfAborted();
    if (this.pending.length >= this.depthLimit) {
      throw new ExecutionQueueFullError();
    }

    return new Promise<T>((resolve, reject) => {
      const task: QueueTask = {
        enqueuedAt: Date.now(),
        run,
        resolve: (value) => resolve(value as T),
        reject,
        signal,
      };
      task.cancel = () => {
        const index = this.pending.indexOf(task);
        if (index >= 0) this.pending.splice(index, 1);
        reject(new DOMException("Execution cancelled", "AbortError"));
      };
      signal?.addEventListener("abort", task.cancel, { once: true });
      this.pending.push(task);
      this.drain();
    });
  }

  private drain() {
    while (this.activeCount < this.concurrency && this.pending.length > 0) {
      const task = this.pending.shift();

      if (!task) {
        return;
      }

      this.activeCount += 1;
      if (task.cancel) task.signal?.removeEventListener("abort", task.cancel);
      void task
        .run(Date.now() - task.enqueuedAt)
        .then(task.resolve)
        .catch(task.reject)
        .finally(() => {
          this.activeCount -= 1;
          this.drain();
        });
    }
  }
}
