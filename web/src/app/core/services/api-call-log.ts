import { Injectable, computed, signal } from '@angular/core';
import { ApiCallRecord } from '../models/api.models';

const MAX_RECORDS = 50;

/** Rolling log of every backend call this session has made, newest first. */
@Injectable({ providedIn: 'root' })
export class ApiCallLog {
  private readonly _records = signal<ApiCallRecord[]>([]);

  readonly records = this._records.asReadonly();
  readonly latest = computed<ApiCallRecord | null>(() => this._records()[0] ?? null);

  record(entry: ApiCallRecord): void {
    this._records.update((list) => [entry, ...list].slice(0, MAX_RECORDS));
  }

  clear(): void {
    this._records.set([]);
  }
}
