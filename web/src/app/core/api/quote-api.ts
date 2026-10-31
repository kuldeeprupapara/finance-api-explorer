import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { StockQuote } from '../models/market.models';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class QuoteApi {
  private readonly api = inject(ApiClient);

  getQuote(symbol: string): Observable<StockQuote> {
    return this.api.get<StockQuote>(`/market/quote/${encodeURIComponent(symbol)}`);
  }

  /** `fresh` bypasses the short REST quote cache for an explicit user refresh. */
  getQuotes(symbols: string[], fresh = false): Observable<StockQuote[]> {
    return this.api.get<StockQuote[]>('/market/quotes', { symbols: symbols.join(','), fresh: fresh || undefined });
  }
}
