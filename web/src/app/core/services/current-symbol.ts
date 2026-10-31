import { Injectable, signal } from '@angular/core';

const DEFAULT_SYMBOL = 'AAPL';
const STORAGE_KEY = 'finance-explorer.current-symbol';

/**
 * The symbol the sidebar's company-data links point at. Without this, links like
 * "Quote Summary" would have no :symbol to navigate to and would be dead until a
 * search was performed -- this keeps them always navigable (default AAPL).
 */
@Injectable({ providedIn: 'root' })
export class CurrentSymbol {
  private readonly _symbol = signal<string>(this.readInitial());
  readonly symbol = this._symbol.asReadonly();

  set(symbol: string): void {
    const normalized = symbol.trim().toUpperCase();
    if (!normalized) {
      return;
    }
    this._symbol.set(normalized);
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      /* ignore */
    }
  }

  private readInitial(): string {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_SYMBOL;
    } catch {
      return DEFAULT_SYMBOL;
    }
  }
}
