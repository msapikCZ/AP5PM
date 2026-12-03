import { Injectable, computed, inject, signal } from '@angular/core';

import { CountdownClock } from './countdown-clock';
import { MatchHistoryService } from './match-history.service';

export interface MatchConfig {
  homeName: string;
  awayName: string;
  periods: number;
  periodMinutes: number;
}

export interface Penalty {
  id: string;
  team: 'home' | 'away';
  durationMs: number;
  remainingMs: number;
}

const MINOR_PENALTY_MS = 2 * 60_000;

const TICK_MS = 100;
const OVERTIME_MINUTES = 5;

@Injectable({ providedIn: 'root' })
export class MatchService {
  private clock = new CountdownClock(20 * 60_000);
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private saving = false;
  private lastTickAt = 0;

  private readonly configState = signal<MatchConfig | null>(null);
  private readonly homeScoreState = signal(0);
  private readonly awayScoreState = signal(0);
  private readonly periodState = signal(1);
  private readonly runningState = signal(false);
  private readonly periodOverState = signal(false);
  private readonly overtimeState = signal(false);
  private readonly remainingMsState = signal(0);
  private readonly history = inject(MatchHistoryService);
  private readonly penaltiesState = signal<Penalty[]>([]);

  readonly config = this.configState.asReadonly();
  readonly homeScore = this.homeScoreState.asReadonly();
  readonly awayScore = this.awayScoreState.asReadonly();
  readonly period = this.periodState.asReadonly();
  readonly running = this.runningState.asReadonly();
  readonly periodOver = this.periodOverState.asReadonly();
  readonly overtime = this.overtimeState.asReadonly();
  readonly remainingMs = this.remainingMsState.asReadonly();

  readonly hasMatch = computed(() => this.configState() !== null);
  readonly homeName = computed(() => this.configState()?.homeName ?? '');
  readonly awayName = computed(() => this.configState()?.awayName ?? '');
  readonly homePenalties = computed(() => this.penaltiesState().filter((p) => p.team === 'home'));
  readonly awayPenalties = computed(() => this.penaltiesState().filter((p) => p.team === 'away'));
  readonly totalPeriods = computed(() => this.configState()?.periods ?? 0);
  readonly periodNumbers = computed(() => Array.from({ length: this.totalPeriods() }, (_, i) => i + 1));
  readonly isLastPeriod = computed(() => this.overtimeState() || this.periodState() >= this.totalPeriods());
  readonly canOvertime = computed(
    () =>
      this.periodOver() &&
      !this.overtimeState() &&
      this.periodState() >= this.totalPeriods() &&
      this.homeScoreState() === this.awayScoreState(),
  );
  readonly periodLabel = computed(() =>
    this.overtimeState() ? 'Prodloužení' : `Třetina ${this.periodState()} / ${this.totalPeriods()}`,
  );
  readonly display = computed(() => {
    const totalSeconds = Math.ceil(this.remainingMsState() / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  });

  start(config: MatchConfig): void {
    this.stopTicking();
    this.clock = new CountdownClock(config.periodMinutes * 60_000);
    this.configState.set(config);
    this.homeScoreState.set(0);
    this.awayScoreState.set(0);
    this.periodState.set(1);
    this.overtimeState.set(false);
    this.runningState.set(false);
    this.syncTime();
    this.penaltiesState.set([]);
  }

  
  async saveResult(): Promise<void> {
    const config = this.configState();
    if (!config || this.saving) {
      return;
    }
    this.saving = true;
    try {
      await this.history.add({
        id: crypto.randomUUID(),
        homeName: config.homeName,
        awayName: config.awayName,
        homeScore: this.homeScoreState(),
        awayScore: this.awayScoreState(),
        periods: config.periods,
        overtime: this.overtimeState(),
        createdAt: new Date().toISOString(),
      });
    } finally {
      this.saving = false;
    }
  }

  end(): void {
    this.stopTicking();
    this.runningState.set(false);
    this.configState.set(null);
    this.penaltiesState.set([]);
  }

  toggle(): void {
    if (this.runningState()) {
      this.applyElapsed(); 
      this.clock.pause();
      this.stopTicking();
      this.runningState.set(false);
      this.syncTime();
    } else {
      this.lastTickAt = Date.now();
      this.clock.start();
      this.runningState.set(true);
      this.intervalId = setInterval(() => {
        this.tick();
      }, TICK_MS);
    }
  }

  

  changeScore(team: 'home' | 'away', delta: number): void {
    const score = team === 'home' ? this.homeScoreState : this.awayScoreState;
    score.update((value) => Math.max(0, value + delta));
    if (delta > 0) {
      this.endMinorPenaltyAfterGoal(team);
    }
  }

  setPeriod(value: number): void {
    if (value === this.periodState() && !this.overtimeState()) {
      return;
    }
    this.stopTicking();
    this.runningState.set(false);
    this.overtimeState.set(false);
    this.periodState.set(value);
    this.clock = new CountdownClock((this.configState()?.periodMinutes ?? 20) * 60_000);
    this.syncTime();
  }

  nextPeriod(): void {
    this.setPeriod(this.periodState() + 1);
  }

  startOvertime(): void {
    this.stopTicking();
    this.runningState.set(false);
    this.overtimeState.set(true);
    this.clock = new CountdownClock(OVERTIME_MINUTES * 60_000);
    this.syncTime();
  }

  addPenalty(team: 'home' | 'away', minutes: number): void {
    this.penaltiesState.update((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        team,
        durationMs: minutes * 60_000,
        remainingMs: minutes * 60_000,
      },
    ]);
  }

  removePenalty(id: string): void {
    this.penaltiesState.update((list) => list.filter((p) => p.id !== id));
  }

  format(ms: number): string {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  private applyElapsed(): void {
    const now = Date.now();
    const delta = now - this.lastTickAt;
    this.lastTickAt = now;
    if (delta <= 0) {
      return;
    }
    this.penaltiesState.update((list) =>
      list
        .map((p) => ({ ...p, remainingMs: Math.max(0, p.remainingMs - delta) }))
        .filter((p) => p.remainingMs > 0),
    );
  }

  private endMinorPenaltyAfterGoal(scorer: 'home' | 'away'): void {
    const opponent = scorer === 'home' ? 'away' : 'home';
    const list = this.penaltiesState();
    if (list.some((p) => p.team === scorer)) {
      return;
    }
    const target = list.find((p) => p.team === opponent && p.durationMs === MINOR_PENALTY_MS);
    if (target) {
      this.removePenalty(target.id);
    }
  }

  setPenaltyRemaining(id: string, seconds: number): void {
    const ms = Math.max(0, seconds) * 1000;
    if (ms === 0) {
      this.removePenalty(id);
      return;
    }
    this.penaltiesState.update((list) =>
      list.map((p) => (p.id === id ? { ...p, remainingMs: ms, durationMs: Math.max(p.durationMs, ms) } : p)),
    );
  }

  getPenalty(id: string): Penalty | undefined {
    return this.penaltiesState().find((p) => p.id === id);
  }

  adjustTime(deltaSeconds: number): void {
    if (this.runningState()) {
      return;
    }
    this.clock.adjust(deltaSeconds * 1000);
    this.syncTime();
  }

  setRemainingSeconds(seconds: number): void {
    if (this.runningState()) {
      return;
    }
    this.clock.setRemaining(seconds * 1000);
    this.syncTime();
  }

  private tick(): void {
    this.applyElapsed();
    this.syncTime();
    if (this.clock.remainingMs === 0) {
      this.clock.pause();
      this.stopTicking();
      this.runningState.set(false);
    }
  }

  private syncTime(): void {
    this.remainingMsState.set(this.clock.remainingMs);
    this.periodOverState.set(this.clock.remainingMs === 0);
  }

  private stopTicking(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
