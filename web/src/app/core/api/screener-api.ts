import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ScreenerRequest, ScreenerResult } from '../models/screener.models';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class ScreenerApi {
  private readonly api = inject(ApiClient);

  screen(request: ScreenerRequest): Observable<ScreenerResult> {
    return this.api.post<ScreenerResult>('/market/screener', request);
  }
}
