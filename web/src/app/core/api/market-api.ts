import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MarketCoverage, MarketSession, MarketSummary, MarketTime, TrendingResponse } from '../models/market.models';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class MarketApi {
  private readonly api = inject(ApiClient);

  getSummary(region = 'US'): Observable<MarketSummary> {
    return this.api.get<MarketSummary>('/market/summary', { region });
  }

  getTime(): Observable<MarketTime> {
    return this.api.get<MarketTime>('/market/time');
  }

  getCoverage(): Observable<MarketCoverage> {
    return this.api.get<MarketCoverage>('/market/coverage');
  }

  getSessions(exchanges?: string[]): Observable<MarketSession[]> {
    return this.api.get<MarketSession[]>('/market/sessions', { exchanges: exchanges?.join(',') });
  }

  getTrending(region = 'US'): Observable<TrendingResponse> {
    return this.api.get<TrendingResponse>('/market/trending', { region });
  }
}
