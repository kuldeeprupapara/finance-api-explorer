import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api-config';
import { StockQuote, StreamingStatus } from '../models/market.models';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class StreamingApi {
  private readonly api = inject(ApiClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getStatus(): Observable<StreamingStatus> {
    return this.api.get<StreamingStatus>('/market/streaming/status');
  }

  /** Opens one SSE connection; the backend pushes Yahoo WebSocket events as they arrive. */
  streamQuotes(symbols: string[]): Observable<StockQuote> {
    return new Observable<StockQuote>((subscriber) => {
      const params = new URLSearchParams({
        symbols: symbols.join(','),
      });
      const source = new EventSource(`${this.baseUrl}/market/streaming/quotes?${params}`);

      const onQuote = (event: Event): void => {
        try {
          subscriber.next(JSON.parse((event as MessageEvent<string>).data) as StockQuote);
        } catch {
          subscriber.error(new Error('The streaming endpoint returned invalid quote data.'));
          source.close();
        }
      };

      const onError = (): void => {
        // EventSource retries silently by default, which leaves Angular displaying a
        // stale “connected” state. Close it and let RxJS perform bounded backoff.
        source.close();
        subscriber.error(new Error('The quote stream was interrupted.'));
      };

      source.addEventListener('quote', onQuote);
      source.addEventListener('error', onError);

      return () => {
        source.removeEventListener('quote', onQuote);
        source.removeEventListener('error', onError);
        source.close();
      };
    });
  }
}
