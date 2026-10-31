import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ChartResponse } from '../models/market.models';
import { ApiClient } from './api-client';

export interface ChartQuery {
  range: string;
  interval: string;
  period1?: number;
  period2?: number;
  events?: boolean;
  includeAdjustedClose?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ChartApi {
  private readonly api = inject(ApiClient);

  getChart(symbol: string, query: ChartQuery): Observable<ChartResponse> {
    return this.api.get<ChartResponse>(`/market/chart/${encodeURIComponent(symbol)}`, {
      range: query.range,
      interval: query.interval,
      period1: query.period1,
      period2: query.period2,
      events: query.events,
      includeAdjustedClose: query.includeAdjustedClose,
    });
  }
}
