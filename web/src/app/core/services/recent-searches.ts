import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'finance-explorer.recent-searches';
const MAX_ENTRIES = 10;

export interface RecentSearchEntry {
  symbol: string;
  label: string;
  at: string;
}

@Injectable({ providedIn: 'root' })
export class RecentSearches {
  private readonly _entries = signal<RecentSearchEntry[]>(this.readInitial());
  readonly entries = this._entries.asReadonly();

  add(symbol: string, label: string): void {
    const entry: RecentSearchEntry = { symbol: symbol.toUpperCase(), label, at: new Date().toISOString() };
    this._entries.update((list) => {
      const withoutDuplicate = list.filter((e) => e.symbol !== entry.symbol);
      return [entry, ...withoutDuplicate].slice(0, MAX_ENTRIES);
    });
    this.persist();
  }

  clear(): void {
    this._entries.set([]);
    this.persist();
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._entries()));
    } catch {
      /* ignore */
    }
  }

  private readInitial(): RecentSearchEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as RecentSearchEntry[]) : [];
    } catch {
      return [];
    }
  }
}
