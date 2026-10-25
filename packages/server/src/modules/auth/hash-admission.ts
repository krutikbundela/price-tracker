interface Waiting {
  start(): void;
  reject(): void;
  timer: ReturnType<typeof setTimeout>;
}
export class HashAdmissionError extends Error {
  constructor() {
    super('Password computation unavailable');
  }
}
// Fixed per-process policy. Replica-wide capacity is an operations obligation.
export class HashAdmission {
  #active = 0;
  #waiting: Waiting[] = [];
  #closed = false;
  get counts() {
    return { active: this.#active, waiting: this.#waiting.length };
  }
  run<T>(operation: () => Promise<T>): Promise<T> {
    if (this.#closed) return Promise.reject(new HashAdmissionError());
    if (this.#active < 2) return this.#execute(operation);
    if (this.#waiting.length >= 20) return Promise.reject(new HashAdmissionError());
    return new Promise<T>((resolve, reject) => {
      const deadline = performance.now() + 2000;
      const job: Waiting = {
        start: () => {
          clearTimeout(job.timer);
          if (this.#closed || performance.now() >= deadline) {
            reject(new HashAdmissionError());
            this.#drain();
            return;
          }
          void this.#execute(operation).then(resolve, reject);
        },
        reject: () => reject(new HashAdmissionError()),
        timer: setTimeout(() => {
          const index = this.#waiting.indexOf(job);
          if (index >= 0) {
            this.#waiting.splice(index, 1);
            job.reject();
          }
        }, 2000),
      };
      this.#waiting.push(job);
    });
  }
  #execute<T>(operation: () => Promise<T>): Promise<T> {
    this.#active++;
    return Promise.resolve()
      .then(operation)
      .finally(() => {
        this.#active--;
        this.#drain();
      });
  }
  #drain() {
    while (!this.#closed && this.#active < 2 && this.#waiting.length)
      this.#waiting.shift()?.start();
  }
  close() {
    this.#closed = true;
    for (const job of this.#waiting) {
      clearTimeout(job.timer);
      job.reject();
    }
    this.#waiting = [];
    // Running native work cannot be recalled. Caller revision/generation fences
    // still decide whether a completed computation may be used.
  }
}
