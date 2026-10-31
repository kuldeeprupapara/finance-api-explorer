import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'finance-explorer.currency';

export const SUPPORTED_CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'JPY'] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

/**
 * Cosmetic display preference only -- the backend does not perform currency
 * conversion (no FX-rate endpoint exists), so this labels the selection but
 * never recalculates prices. Quotes always render in the instrument's own currency.
 */
@Injectable({ providedIn: 'root' })
export class CurrencyPreference {
  private readonly _currency = signal<CurrencyCode>(this.readInitial());
  readonly currency = this._currency.asReadonly();

  set(currency: CurrencyCode): void {
    this._currency.set(currency);
    try {
      localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      /* ignore */
    }
  }

  private readInitial(): CurrencyCode {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && (SUPPORTED_CURRENCIES as readonly string[]).includes(stored)) {
        return stored as CurrencyCode;
      }
    } catch {
      /* ignore */
    }
    return 'USD';
  }
}
