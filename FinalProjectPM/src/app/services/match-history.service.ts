import { Injectable, computed, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import type { SavedMatch } from '../models/saved-match';

export type MatchSort = 'date' | 'name' | 'goals';
export type ResultFilter = 'all' | 'overtime';

@Injectable({ providedIn: 'root' })
export class MatchHistoryService {
  private readonly storageKey = 'saved-matches';
  private readonly matchesState = signal<SavedMatch[]>([]);
  private readonly initializedState = signal(false);
  private readonly sortState = signal<MatchSort>('date');
  private readonly filterState = signal<ResultFilter>('all');
  private readonly searchState = signal('');
  private initializationPromise: Promise<void> | null = null;

  readonly matches = this.matchesState.asReadonly();
  readonly initialized = this.initializedState.asReadonly();
  readonly sort = this.sortState.asReadonly();
  readonly filter = this.filterState.asReadonly();

  readonly totalGoals = computed(() =>
    this.matchesState().reduce((sum, m) => sum + m.homeScore + m.awayScore, 0),
  );

  readonly filteredMatches = computed(() => {
    const query = this.searchState().trim().toLowerCase();
    const items = this.matchesState().filter((m) => {
      const matchesQuery = !query || `${m.homeName} ${m.awayName}`.toLowerCase().includes(query);
      const matchesFilter = this.filterState() === 'all' || m.overtime;
      return matchesQuery && matchesFilter;
    });

    switch (this.sortState()) {
      case 'name':
        return [...items].sort((a, b) => a.homeName.localeCompare(b.homeName, 'cs'));
      case 'goals':
        return [...items].sort(
          (a, b) => b.homeScore + b.awayScore - (a.homeScore + a.awayScore),
        );
      default:
        return items;
    }
  });

  initialize(): Promise<void> {
    this.initializationPromise ??= this.load();
    return this.initializationPromise;
  }

  setSort(sort: MatchSort): void {
    this.sortState.set(sort);
  }

  setFilter(filter: ResultFilter): void {
    this.filterState.set(filter);
  }

  setSearch(query: string): void {
    this.searchState.set(query);
  }

  async add(match: SavedMatch): Promise<void> {
    await this.initialize();
    this.matchesState.update((items) => [match, ...items]);
    await this.persist();
  }

  async remove(id: string): Promise<void> {
    await this.initialize();
    this.matchesState.update((items) => items.filter((m) => m.id !== id));
    await this.persist();
  }

  async clear(): Promise<void> {
    await this.initialize();
    this.matchesState.set([]);
    await Preferences.remove({ key: this.storageKey });
  }

  private async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: this.storageKey });
      if (value === null) {
        return;
      }
      const parsed: unknown = JSON.parse(value);
      if (!Array.isArray(parsed)) {
        throw new Error('Uložená historie nemá formát pole.');
      }
      this.matchesState.set(parsed as SavedMatch[]);
    } catch (error) {
      console.error('Historii zápasů se nepodařilo načíst.', error);
      this.matchesState.set([]);
    } finally {
      this.initializedState.set(true);
    }
  }

  private async persist(): Promise<void> {
    await Preferences.set({
      key: this.storageKey,
      value: JSON.stringify(this.matchesState()),
    });
  }
}