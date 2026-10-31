import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api-config';
import { ApiCallRecord, ApiError } from '../models/api.models';
import { ApiCallLog } from '../services/api-call-log';
import { ApiException } from './api-exception';
import { generateId } from '../../shared/utils/id';

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

/**
 * The single point every feature service goes through to reach the Spring Boot
 * backend. Centralizes base-URL resolution, query-param building, request
 * timing, and normalizes every failure into an ApiException(ApiError) so
 * screens never have to branch on HttpErrorResponse shape.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly log = inject(ApiCallLog);
  private readonly baseUrl = inject(API_BASE_URL);

  get<T>(path: string, params?: QueryParams): Observable<T> {
    return this.request<T>('GET', path, params);
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.request<T>('POST', path, undefined, body);
  }

  private request<T>(
    method: 'GET' | 'POST',
    path: string,
    params?: QueryParams,
    body?: unknown,
  ): Observable<T> {
    const url = `${this.baseUrl}${path}`;
    const httpParams = this.buildParams(params);
    const start = performance.now();

    return this.http
      .request<T>(method, url, { params: httpParams, body, observe: 'response' })
      .pipe(
        map((response) => {
          this.log.record(
            this.buildRecord(method, url, params, response.status, start, true),
          );
          return response.body as T;
        }),
        catchError((err: HttpErrorResponse) => {
          const apiError = this.toApiError(err, url);
          this.log.record({
            ...this.buildRecord(method, url, params, err.status, start, false),
            errorMessage: apiError.message,
          });
          return throwError(() => new ApiException(apiError));
        }),
      );
  }

  private buildParams(params?: QueryParams): HttpParams {
    let httpParams = new HttpParams();
    if (!params) {
      return httpParams;
    }
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return httpParams;
  }

  private buildRecord(
    method: string,
    url: string,
    params: QueryParams | undefined,
    status: number,
    start: number,
    ok: boolean,
  ): ApiCallRecord {
    return {
      id: generateId(),
      method,
      url,
      queryParams: this.stringifyParams(params),
      status,
      durationMs: Math.round(performance.now() - start),
      timestamp: new Date().toISOString(),
      ok,
    };
  }

  private stringifyParams(params?: QueryParams): Record<string, string> {
    const result: Record<string, string> = {};
    if (!params) {
      return result;
    }
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        result[key] = String(value);
      }
    }
    return result;
  }

  private toApiError(err: HttpErrorResponse, url: string): ApiError {
    const body = err.error as Partial<ApiError> | null;
    if (body && typeof body === 'object' && 'code' in body && 'message' in body) {
      return {
        timestamp: body.timestamp ?? new Date().toISOString(),
        status: body.status ?? err.status,
        code: body.code ?? 'UNKNOWN_ERROR',
        message: body.message ?? err.message,
        requestId: body.requestId ?? 'n/a',
        details: body.details ?? {},
      };
    }
    return {
      timestamp: new Date().toISOString(),
      status: err.status || 0,
      code: err.status === 0 ? 'NETWORK_ERROR' : 'HTTP_ERROR',
      message:
        err.status === 0
          ? `Could not reach the backend at ${url}. Is it running?`
          : err.message,
      requestId: 'n/a',
      details: {},
    };
  }
}
