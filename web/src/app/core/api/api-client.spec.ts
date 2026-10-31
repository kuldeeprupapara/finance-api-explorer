import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { ApiClient } from './api-client';
import { ApiException } from './api-exception';
import { ApiCallLog } from '../services/api-call-log';

describe('ApiClient', () => {
  let api: ApiClient;
  let http: HttpTestingController;
  let log: ApiCallLog;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ApiClient);
    http = TestBed.inject(HttpTestingController);
    log = TestBed.inject(ApiCallLog);
  });

  afterEach(() => http.verify());

  it('issues a GET against the configured base URL and records a successful call', async () => {
    const promise = new Promise((resolve) => {
      api.get<{ symbol: string }>('/market/quote/AAPL').subscribe(resolve);
    });

    const req = http.expectOne('/api/market/quote/AAPL');
    expect(req.request.method).toBe('GET');
    req.flush({ symbol: 'AAPL' });

    const result = await promise;
    expect(result).toEqual({ symbol: 'AAPL' });

    const record = log.latest();
    expect(record?.ok).toBe(true);
    expect(record?.status).toBe(200);
    expect(record?.url).toBe('/api/market/quote/AAPL');
  });

  it('builds query params, skipping undefined/null values', () => {
    api.get('/market/chart/AAPL', { range: '1mo', interval: undefined, events: false }).subscribe();
    const req = http.expectOne(
      (r) => r.url === '/api/market/chart/AAPL' && r.params.get('range') === '1mo' && r.params.get('events') === 'false',
    );
    expect(req.request.params.has('interval')).toBe(false);
    req.flush({});
  });

  it('normalizes a backend ApiError body into an ApiException', async () => {
    let caught: unknown;
    api.get('/market/quote/BOGUS').subscribe({
      error: (err) => (caught = err),
    });

    const req = http.expectOne('/api/market/quote/BOGUS');
    req.flush(
      { timestamp: '2026-01-01T00:00:00Z', status: 404, code: 'SYMBOL_NOT_FOUND', message: 'not found', requestId: 'r1', details: {} },
      { status: 404, statusText: 'Not Found' },
    );

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(caught).toBeInstanceOf(ApiException);
    expect((caught as ApiException).error.code).toBe('SYMBOL_NOT_FOUND');

    const record = log.latest();
    expect(record?.ok).toBe(false);
    expect(record?.status).toBe(404);
  });

  it('synthesizes a NETWORK_ERROR when the backend is unreachable (status 0)', async () => {
    let caught: unknown;
    api.get('/market/quote/AAPL').subscribe({
      error: (err) => (caught = err),
    });

    const req = http.expectOne('/api/market/quote/AAPL');
    req.error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(caught).toBeInstanceOf(ApiException);
    expect((caught as ApiException).error.code).toBe('NETWORK_ERROR');
  });

  it('sends a POST with a JSON body', () => {
    api.post('/market/screener', { region: 'US' }).subscribe();
    const req = http.expectOne('/api/market/screener');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ region: 'US' });
    req.flush({});
  });
});
