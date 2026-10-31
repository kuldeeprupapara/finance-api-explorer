import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SearchResult } from '../models/market.models';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class SearchApi {
  private readonly api = inject(ApiClient);

  search(query: string, count = 10): Observable<SearchResult> {
    return this.api.get<SearchResult>('/market/search', { q: query, count });
  }
}
