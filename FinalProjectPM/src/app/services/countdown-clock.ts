export class CountdownClock {
  private readonly durationMs: number;
  private readonly now: () => number;
  private remainingAtStartMs: number;
  private startedAt: number | null = null;

  constructor(durationMs: number, now: () => number = () => Date.now()) {
    this.durationMs = durationMs;
    this.now = now;
    this.remainingAtStartMs = durationMs;
  }

  get running(): boolean {
    return this.startedAt !== null;
  }

  get remainingMs(): number {
    if (this.startedAt === null) {
      return this.remainingAtStartMs;
    }
    return Math.max(0, this.remainingAtStartMs - (this.now() - this.startedAt));
  }

  start(): void {
    if (this.startedAt === null && this.remainingAtStartMs > 0) {
      this.startedAt = this.now();
    }
  }

  pause(): void {
    if (this.startedAt !== null) {
      this.remainingAtStartMs = this.remainingMs;
      this.startedAt = null;
    }
  }

  reset(): void {
    this.startedAt = null;
    this.remainingAtStartMs = this.durationMs;
  }

  setRemaining(ms: number): void {
    this.remainingAtStartMs = Math.min(this.durationMs, Math.max(0, ms));
    if (this.startedAt !== null) {
      this.startedAt = this.now();
    }
  }

  adjust(deltaMs: number): void {
    this.setRemaining(this.remainingMs + deltaMs);
  }
}
