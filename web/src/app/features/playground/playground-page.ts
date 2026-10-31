import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Observable, catchError, finalize, of } from 'rxjs';
import { ApiException, toDisplayError } from '../../core/api/api-exception';
import { ChartApi } from '../../core/api/chart-api';
import { CompanyApi } from '../../core/api/company-api';
import { HealthApi } from '../../core/api/health-api';
import { MarketApi } from '../../core/api/market-api';
import { QuoteApi } from '../../core/api/quote-api';
import { ScreenerApi } from '../../core/api/screener-api';
import { SearchApi } from '../../core/api/search-api';
import { StreamingApi } from '../../core/api/streaming-api';
import { ApiCallRecord, ApiError } from '../../core/models/api.models';
import { CurrentSymbol } from '../../core/services/current-symbol';
import { EndpointHeader } from '../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../shared/components/error-state/error-state';
import { JsonResponseViewer } from '../../shared/components/json-response-viewer/json-response-viewer';
import { RequestInspector } from '../../shared/components/request-inspector/request-inspector';
import { generateId } from '../../shared/utils/id';

type FieldType = 'text' | 'select' | 'number' | 'checkbox' | 'date';

interface PlaygroundField {
  key: string;
  label: string;
  type: FieldType;
  options?: readonly string[];
  placeholder?: string;
}

interface PlaygroundEndpoint {
  key: string;
  label: string;
  group: string;
  method: 'GET' | 'POST';
  route: string;
  fields: PlaygroundField[];
  /** POST endpoints use a raw JSON body editor instead of discrete fields. */
  bodyTemplate?: string;
}

const REGIONS = ['US', 'GB', 'IN', 'CA', 'AU', 'DE', 'FR', 'JP', 'HK', 'SG'] as const;
const RANGES = ['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max'] as const;
const INTERVALS = ['1m', '5m', '15m', '30m', '1h', '1d', '1wk', '1mo', '3mo'] as const;

const ENDPOINTS: PlaygroundEndpoint[] = [
  {
    key: 'chart',
    label: 'Chart / Historical Data',
    group: 'Market Data',
    method: 'GET',
    route: '/api/market/chart/{symbol}',
    fields: [
      { key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'AAPL' },
      { key: 'range', label: 'Range', type: 'select', options: RANGES },
      { key: 'interval', label: 'Interval', type: 'select', options: INTERVALS },
      { key: 'events', label: 'Include events', type: 'checkbox' },
      { key: 'includeAdjustedClose', label: 'Include adjusted close', type: 'checkbox' },
    ],
  },
  {
    key: 'quote',
    label: 'Quote / Live Price',
    group: 'Market Data',
    method: 'GET',
    route: '/api/market/quote/{symbol}',
    fields: [{ key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'AAPL' }],
  },
  {
    key: 'quotes',
    label: 'Multiple Quotes',
    group: 'Market Data',
    method: 'GET',
    route: '/api/market/quotes',
    fields: [{ key: 'symbols', label: 'Symbols (comma separated)', type: 'text', placeholder: 'AAPL,MSFT' }],
  },
  {
    key: 'search',
    label: 'Search',
    group: 'Market Data',
    method: 'GET',
    route: '/api/market/search',
    fields: [
      { key: 'q', label: 'Query', type: 'text', placeholder: 'apple' },
      { key: 'count', label: 'Count', type: 'number' },
    ],
  },
  {
    key: 'marketSummary',
    label: 'Market Summary',
    group: 'Market Data',
    method: 'GET',
    route: '/api/market/summary',
    fields: [{ key: 'region', label: 'Region', type: 'select', options: REGIONS }],
  },
  {
    key: 'marketTime',
    label: 'Market Time',
    group: 'Market Data',
    method: 'GET',
    route: '/api/market/time',
    fields: [],
  },
  {
    key: 'trending',
    label: 'Trending Tickers',
    group: 'Market Data',
    method: 'GET',
    route: '/api/market/trending',
    fields: [{ key: 'region', label: 'Region', type: 'select', options: REGIONS }],
  },
  {
    key: 'streamingStatus',
    label: 'Streaming Status',
    group: 'Real-Time',
    method: 'GET',
    route: '/api/market/streaming/status',
    fields: [],
  },
  {
    key: 'companySummary',
    label: 'Quote Summary',
    group: 'Company Data',
    method: 'GET',
    route: '/api/company/{symbol}/summary',
    fields: [{ key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'AAPL' }],
  },
  {
    key: 'companyFinancials',
    label: 'Financials',
    group: 'Company Data',
    method: 'GET',
    route: '/api/company/{symbol}/financials',
    fields: [
      { key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'AAPL' },
      { key: 'period', label: 'Period', type: 'select', options: ['annual', 'quarterly'] },
    ],
  },
  {
    key: 'companyOptions',
    label: 'Options Chain',
    group: 'Company Data',
    method: 'GET',
    route: '/api/company/{symbol}/options',
    fields: [
      { key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'AAPL' },
      { key: 'expiration', label: 'Expiration (epoch seconds, optional)', type: 'number' },
    ],
  },
  {
    key: 'companyProfile',
    label: 'Company Profile',
    group: 'Company Data',
    method: 'GET',
    route: '/api/company/{symbol}/profile',
    fields: [{ key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'AAPL' }],
  },
  {
    key: 'companyHolders',
    label: 'Holders',
    group: 'Company Data',
    method: 'GET',
    route: '/api/company/{symbol}/holders',
    fields: [{ key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'AAPL' }],
  },
  {
    key: 'companySustainability',
    label: 'Sustainability',
    group: 'Company Data',
    method: 'GET',
    route: '/api/company/{symbol}/sustainability',
    fields: [{ key: 'symbol', label: 'Symbol', type: 'text', placeholder: 'AAPL' }],
  },
  {
    key: 'screener',
    label: 'Screener',
    group: 'Screener',
    method: 'POST',
    route: '/api/market/screener',
    fields: [],
    bodyTemplate: JSON.stringify(
      {
        region: 'US',
        quoteType: 'EQUITY',
        criteria: [{ field: 'regularMarketChangePercent', operator: 'GT', value: '0' }],
        size: 25,
        offset: 0,
      },
      null,
      2,
    ),
  },
  {
    key: 'systemHealth',
    label: 'System Health',
    group: 'System',
    method: 'GET',
    route: '/api/system/health',
    fields: [],
  },
  {
    key: 'endpointStatuses',
    label: 'Endpoint Status Registry',
    group: 'System',
    method: 'GET',
    route: '/api/market/endpoints/status',
    fields: [],
  },
];

@Component({
  selector: 'app-playground-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, EndpointHeader, ErrorState, JsonResponseViewer, RequestInspector],
  templateUrl: './playground-page.html',
})
export class PlaygroundPage {
  private readonly chartApi = inject(ChartApi);
  private readonly quoteApi = inject(QuoteApi);
  private readonly searchApi = inject(SearchApi);
  private readonly marketApi = inject(MarketApi);
  private readonly companyApi = inject(CompanyApi);
  private readonly screenerApi = inject(ScreenerApi);
  private readonly streamingApi = inject(StreamingApi);
  private readonly healthApi = inject(HealthApi);
  private readonly currentSymbol = inject(CurrentSymbol);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly endpoints = ENDPOINTS;
  protected readonly groups = [...new Set(ENDPOINTS.map((e) => e.group))];

  protected readonly selectedKey = signal(ENDPOINTS[0].key);
  protected readonly selectedEndpoint = computed(
    () => this.endpoints.find((e) => e.key === this.selectedKey())!,
  );

  protected readonly fieldValues = signal<Record<string, string | boolean>>({});
  protected readonly jsonBody = signal('');

  protected readonly isLoading = signal(false);
  protected readonly response = signal<unknown>(null);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly record = signal<ApiCallRecord | null>(null);

  constructor() {
    this.selectEndpoint(this.selectedKey());
  }

  selectEndpoint(key: string): void {
    this.selectedKey.set(key);
    const endpoint = this.endpoints.find((e) => e.key === key)!;
    const defaults: Record<string, string | boolean> = {};
    for (const field of endpoint.fields) {
      if (field.key === 'symbol') {
        defaults[field.key] = this.currentSymbol.symbol();
      } else if (field.type === 'select' && field.options?.length) {
        defaults[field.key] = field.options[0];
      } else if (field.type === 'checkbox') {
        defaults[field.key] = true;
      } else {
        defaults[field.key] = '';
      }
    }
    this.fieldValues.set(defaults);
    this.jsonBody.set(endpoint.bodyTemplate ?? '');
    this.response.set(null);
    this.error.set(null);
    this.record.set(null);
  }

  setField(key: string, value: string | boolean): void {
    this.fieldValues.update((v) => ({ ...v, [key]: value }));
  }

  execute(): void {
    const endpoint = this.selectedEndpoint();
    const values = this.fieldValues();
    const start = performance.now();
    this.isLoading.set(true);
    this.error.set(null);

    let observable$: Observable<unknown>;
    try {
      observable$ = this.buildRequest(endpoint, values);
    } catch (e) {
      this.isLoading.set(false);
      this.error.set(toDisplayError(e));
      return;
    }

    const url = this.resolvedUrl(endpoint, values);
    const queryParams = endpoint.method === 'GET' ? this.toQueryParams(endpoint, values) : {};

    observable$
      .pipe(
        catchError((err: unknown) => {
          const apiError = err instanceof ApiException ? err.error : toDisplayError(err);
          this.error.set(apiError);
          this.record.set({
            id: generateId(),
            method: endpoint.method,
            url,
            queryParams,
            status: apiError?.status ?? null,
            durationMs: Math.round(performance.now() - start),
            timestamp: new Date().toISOString(),
            ok: false,
            errorMessage: apiError?.message,
          });
          return of(null);
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result !== null) {
          this.response.set(result);
          this.record.set({
            id: generateId(),
            method: endpoint.method,
            url,
            queryParams,
            status: 200,
            durationMs: Math.round(performance.now() - start),
            timestamp: new Date().toISOString(),
            ok: true,
          });
        }
      });
  }

  private buildRequest(endpoint: PlaygroundEndpoint, values: Record<string, string | boolean>): Observable<unknown> {
    const str = (key: string) => String(values[key] ?? '').trim();
    const bool = (key: string) => Boolean(values[key]);
    const num = (key: string) => {
      const raw = str(key);
      return raw === '' ? undefined : Number(raw);
    };

    switch (endpoint.key) {
      case 'chart':
        return this.chartApi.getChart(str('symbol') || 'AAPL', {
          range: str('range') || '1mo',
          interval: str('interval') || '1d',
          events: bool('events'),
          includeAdjustedClose: bool('includeAdjustedClose'),
        });
      case 'quote':
        return this.quoteApi.getQuote(str('symbol') || 'AAPL');
      case 'quotes':
        return this.quoteApi.getQuotes(
          str('symbols')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        );
      case 'search':
        return this.searchApi.search(str('q'), num('count') ?? 10);
      case 'marketSummary':
        return this.marketApi.getSummary(str('region') || 'US');
      case 'marketTime':
        return this.marketApi.getTime();
      case 'trending':
        return this.marketApi.getTrending(str('region') || 'US');
      case 'streamingStatus':
        return this.streamingApi.getStatus();
      case 'companySummary':
        return this.companyApi.getSummary(str('symbol') || 'AAPL');
      case 'companyFinancials':
        return this.companyApi.getFinancials(str('symbol') || 'AAPL', (str('period') || 'annual') as 'annual' | 'quarterly');
      case 'companyOptions':
        return this.companyApi.getOptions(str('symbol') || 'AAPL', num('expiration'));
      case 'companyProfile':
        return this.companyApi.getProfile(str('symbol') || 'AAPL');
      case 'companyHolders':
        return this.companyApi.getHolders(str('symbol') || 'AAPL');
      case 'companySustainability':
        return this.companyApi.getSustainability(str('symbol') || 'AAPL');
      case 'screener':
        return this.screenerApi.screen(JSON.parse(this.jsonBody()));
      case 'systemHealth':
        return this.healthApi.getSystemHealth();
      case 'endpointStatuses':
        return this.healthApi.getEndpointStatuses();
      default:
        throw new Error(`Unknown playground endpoint '${endpoint.key}'`);
    }
  }

  private resolvedUrl(endpoint: PlaygroundEndpoint, values: Record<string, string | boolean>): string {
    if (!endpoint.route.includes('{symbol}')) {
      return endpoint.route;
    }
    const symbol = encodeURIComponent(String(values['symbol'] ?? '').trim() || 'AAPL');
    return endpoint.route.replace('{symbol}', symbol);
  }

  private toQueryParams(endpoint: PlaygroundEndpoint, values: Record<string, string | boolean>): Record<string, string> {
    const params: Record<string, string> = {};
    for (const field of endpoint.fields) {
      if (field.key === 'symbol' || field.key === 'symbols') continue;
      const value = values[field.key];
      if (value !== undefined && value !== '') {
        params[field.key] = String(value);
      }
    }
    return params;
  }
}
