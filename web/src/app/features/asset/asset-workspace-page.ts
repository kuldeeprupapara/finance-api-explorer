import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, retry, timer } from 'rxjs';
import { ChartApi } from '../../core/api/chart-api';
import { CompanyApi } from '../../core/api/company-api';
import { QuoteApi } from '../../core/api/quote-api';
import { StreamingApi } from '../../core/api/streaming-api';
import { NewsApi } from '../../core/api/news-api';
import { StockQuote } from '../../core/models/market.models';
import { CurrentSymbol } from '../../core/services/current-symbol';
import { CandlestickChart } from '../../shared/components/candlestick-chart/candlestick-chart';
import { DataFreshnessIndicator } from '../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { ErrorState } from '../../shared/components/error-state/error-state';
import { FinancialMetricCard } from '../../shared/components/financial-metric-card/financial-metric-card';
import { LoadingSkeleton } from '../../shared/components/loading-skeleton/loading-skeleton';
import { formatCompact, formatNumber, formatPercent } from '../../shared/utils/format';
import { toDisplayError } from '../../core/api/api-exception';
import { NewsHeadlines } from '../../shared/components/news-headlines/news-headlines';

type Tab =
  | 'overview'
  | 'chart'
  | 'financials'
  | 'options'
  | 'ownership'
  | 'esg'
  | 'profile'
  | 'markets'
  | 'news';

const SUFFIX_CURRENCY: Record<string, string> = {
  NS: 'INR',
  BO: 'INR',
  L: 'GBp',
  TO: 'CAD',
  AX: 'AUD',
  DE: 'EUR',
  PA: 'EUR',
  T: 'JPY',
  HK: 'HKD',
  SI: 'SGD',
};

function mergeQuote(base: StockQuote | undefined, live: StockQuote | null): StockQuote | undefined {
  if (!live) return base;
  if (!base) return live;

  // Non-null values from the stream win; nulls never overwrite snapshot data.
  const merged = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(live)) {
    if (value !== null && value !== undefined) merged[key] = value;
  }
  const result = merged as unknown as StockQuote;

  // Static / session fields: trust the REST snapshot when it has them.
  result.marketState = base.marketState ?? live.marketState;
  result.currency = base.currency ?? live.currency;
  result.exchange = base.exchange ?? live.exchange;
  result.shortName = base.shortName ?? live.shortName;
  result.longName = base.longName ?? live.longName;

  // Stream ticks often report partial volume; keep the larger figure.
  result.volume = Math.max(base.volume ?? 0, live.volume ?? 0) || (base.volume ?? live.volume);
  return result;
}

@Component({
  selector: 'app-asset-workspace-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    CandlestickChart,
    DataFreshnessIndicator,
    EmptyState,
    ErrorState,
    FinancialMetricCard,
    LoadingSkeleton,
    NewsHeadlines,
  ],
  templateUrl: './asset-workspace-page.html',
})
export class AssetWorkspacePage {
  private readonly route = inject(ActivatedRoute);
  private readonly quoteApi = inject(QuoteApi);
  private readonly streamingApi = inject(StreamingApi);
  private readonly chartApi = inject(ChartApi);
  private readonly companyApi = inject(CompanyApi);
  private readonly newsApi = inject(NewsApi);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly symbol = toSignal(
    this.route.paramMap.pipe(map((params) => (params.get('symbol') ?? 'AAPL').toUpperCase())),
    { initialValue: 'AAPL' },
  );
  protected readonly tab = toSignal(
    this.route.queryParamMap.pipe(map((params) => (params.get('tab') ?? 'overview') as Tab)),
    { initialValue: 'overview' as Tab },
  );
  protected readonly isCrypto = computed(
    () => this.symbol().includes('-') || this.symbol().endsWith('USD'),
  );
  protected readonly tabs = computed(() =>
    this.isCrypto()
      ? [
          { id: 'overview', label: 'Overview' },
          { id: 'chart', label: 'Chart' },
          { id: 'news', label: 'News' },
          { id: 'markets', label: 'Markets' },
        ]
      : [
          { id: 'overview', label: 'Overview' },
          { id: 'chart', label: 'Chart' },
          { id: 'news', label: 'News' },
          { id: 'financials', label: 'Financials' },
          { id: 'options', label: 'Options' },
          { id: 'ownership', label: 'Ownership' },
          { id: 'esg', label: 'ESG' },
          { id: 'profile', label: 'Profile' },
        ],
  );

  protected readonly quote = rxResource({
    params: () => this.symbol(),
    stream: ({ params }) => this.quoteApi.getQuote(params),
  });
  private readonly streamedQuote = signal<StockQuote | null>(null);

  // Stream ticks are merged onto the REST snapshot instead of replacing it.
  protected readonly displayQuote = computed(() => {
    const base = this.quote.hasValue() ? this.quote.value() : undefined;
    const live = this.streamedQuote();
    const merged = mergeQuote(base, live);
    if (!merged) return merged;
    if (!merged.currency) {
      const suffix = merged.symbol.includes('.') ? merged.symbol.split('.').pop()! : '';
      const inferred = suffix ? SUFFIX_CURRENCY[suffix] : this.isCrypto() ? undefined : 'USD';
      if (inferred) return { ...merged, currency: inferred };
    }
    return merged;
  });
  protected readonly streamState = signal<'connecting' | 'live' | 'reconnecting' | 'unavailable'>(
    'connecting',
  );

  protected readonly chart = rxResource({
    params: () => (this.tab() === 'chart' ? this.symbol() : undefined),
    stream: ({ params }) =>
      this.chartApi.getChart(params!, {
        range: '3mo',
        interval: '1d',
        includeAdjustedClose: true,
        events: !this.isCrypto(),
      }),
  });
  protected readonly companySummary = rxResource({
    params: () => (!this.isCrypto() && this.tab() === 'overview' ? this.symbol() : undefined),
    stream: ({ params }) => this.companyApi.getSummary(params!),
  });
  protected readonly news = rxResource({
    params: () => (this.tab() === 'news' ? this.symbol() : undefined),
    stream: ({ params }) => this.newsApi.forAsset(params!),
  });
  protected readonly apiError = computed(() =>
    toDisplayError(this.quote.error() ?? this.chart.error() ?? this.companySummary.error()),
  );

  readonly formatNumber = formatNumber;
  readonly formatPercent = formatPercent;
  readonly formatCompact = formatCompact;

  constructor() {
    effect((onCleanup) => {
      const symbol = this.symbol();
      this.currentSymbol.set(symbol);
      this.streamedQuote.set(null);
      this.streamState.set('connecting');
      const subscription = this.streamingApi
        .streamQuotes([symbol])
        .pipe(
          retry({
            delay: (_error, count) => {
              this.streamState.set('reconnecting');
              return timer(Math.min(1_000 * 2 ** Math.min(count - 1, 4), 15_000));
            },
          }),
        )
        .subscribe({
          next: (quote) => {
            this.streamedQuote.set(quote);
            this.streamState.set('live');
          },
          error: () => this.streamState.set('unavailable'),
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  retry(): void {
    this.quote.reload();
    this.chart.reload();
    this.companySummary.reload();
  }
}
