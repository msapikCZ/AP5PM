import { Injectable, computed, signal } from '@angular/core';

import { CountdownClock } from './countdown-clock';

export interface MatchConfig {
  homeName: string;
  awayName: string;
  periods: number;
  periodMinutes: number;
}

const TICK_MS = 100;

@Injectable({ providedIn: 'root' })
export class MatchService {
  private clock = new CountdownClock(20 * 60_000);
  private intervalId: ReturnType<typeof setInterval> | null = null;

  private readonly configState = signal<MatchConfig | null>(null);
  private readonly homeScoreState = signal(0);
  private readonly awayScoreState = signal(0);
  private readonly periodState = signal(1);
  private readonly runningState = signal(false);
  private readonly periodOverState = signal(false);
  private readonly remainingMsState = signal(0);

  readonly config = this.configState.asReadonly();
  readonly homeScore = this.homeScoreState.asReadonly();
  readonly awayScore = this.awayScoreState.asReadonly();
  readonly period = this.periodState.asReadonly();
  readonly running = this.runningState.asReadonly();
  readonly periodOver = this.periodOverState.asReadonly();
  readonly remainingMs = this.remainingMsState.asReadonly();

  readonly hasMatch = computed(() => this.configState() !== null);
  readonly homeName = computed(() => this.configState()?.homeName ?? '');
  readonly awayName = computed(() => this.configState()?.awayName ?? '');
  readonly totalPeriods = computed(() => this.configState()?.periods ?? 0);
  readonly periodNumbers = computed(() => Array.from({ length: this.totalPeriods() }, (_, i) => i + 1));
  readonly isLastPeriod = computed(() => this.periodState() >= this.totalPeriods());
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
    this.runningState.set(false);
    this.syncTime();
  }

  end(): void {
    this.stopTicking();
    this.runningState.set(false);
    this.configState.set(null);
  }

  toggle(): void {
    if (this.runningState()) {
      this.clock.pause();
      this.stopTicking();
      this.runningState.set(false);
      this.syncTime();
    } else {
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
  }

  setPeriod(value: number): void {
    if (value === this.periodState()) {
      return;
    }
    this.stopTicking();
    this.runningState.set(false);
    this.periodState.set(value);
    this.clock.reset();
    this.syncTime();
  }

  nextPeriod(): void {
    this.setPeriod(this.periodState() + 1);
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
