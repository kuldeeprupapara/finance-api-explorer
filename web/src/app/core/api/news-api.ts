import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { NewsFeed } from '../models/news.models';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class NewsApi {
  private readonly api = inject(ApiClient);
  forAsset(symbol: string, limit = 6): Observable<NewsFeed> { return this.api.get<NewsFeed>('/news', { symbol, limit }); }
  forRegion(region: string, limit = 4): Observable<NewsFeed> { return this.api.get<NewsFeed>('/news', { region, limit }); }
}
