import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { retry, Subscription, timer } from 'rxjs';
import { toDisplayError } from '../../../core/api/api-exception';
import { StreamingApi } from '../../../core/api/streaming-api';
import { StockQuote } from '../../../core/models/market.models';
import { ApiStatusBadge } from '../../../shared/components/api-status-badge/api-status-badge';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../../shared/components/market-data-table/market-data-table';
import { SymbolSearch } from '../../../shared/components/symbol-search/symbol-search';
import { formatCompact, formatNumber, formatPercent } from '../../../shared/utils/format';

@Component({
  selector: 'app-streaming-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ApiStatusBadge, DatePipe, EmptyState, EndpointHeader, ErrorState, LoadingSkeleton, MarketDataTable, SymbolSearch, TitleCasePipe],
  templateUrl: './streaming-page.html',
})
export class StreamingPage {
  private readonly streamingApi = inject(StreamingApi);
  private readonly destroyRef = inject(DestroyRef);
  private streamSubscription: Subscription | null = null;

  protected readonly status = rxResource({ stream: () => this.streamingApi.getStatus() });

  protected readonly apiError = computed(() => toDisplayError(this.status.error()));

  protected readonly watchedSymbols = signal<string[]>([]);
  private readonly quoteBySymbol = signal<Record<string, StockQuote>>({});
  protected readonly quotes = computed(() =>
    this.watchedSymbols()
      .map((symbol) => this.quoteBySymbol()[symbol])
      .filter((quote): quote is StockQuote => Boolean(quote)),
  );
  protected readonly connectionState = signal<'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error'>('idle');
  protected readonly lastUpdated = signal<Date | null>(null);

  protected readonly columns: TableColumn<StockQuote>[] = [
    { key: 'symbol', label: 'Symbol' },
    { key: 'shortName', label: 'Name' },
    { key: 'regularMarketPrice', label: 'Price', align: 'right', format: (q) => formatNumber(q.regularMarketPrice) },
    { key: 'change', label: 'Change', align: 'right', format: (q) => formatNumber(q.change) },
    { key: 'changePercent', label: 'Change %', align: 'right', format: (q) => formatPercent(q.changePercent) },
    { key: 'volume', label: 'Volume', align: 'right', format: (q) => formatCompact(q.volume) },
    { key: 'bid', label: 'Bid', align: 'right', format: (q) => formatNumber(q.bid) },
    { key: 'ask', label: 'Ask', align: 'right', format: (q) => formatNumber(q.ask) },
    { key: 'marketState', label: 'Status' },
  ];

  protected readonly rowKeyFn = (quote: StockQuote): string => quote.symbol;

  addSymbol(symbol: string): void {
    const normalized = symbol.trim().toUpperCase();
    if (normalized && !this.watchedSymbols().includes(normalized)) {
      this.watchedSymbols.update((list) => [...list, normalized]);
      this.restartStream();
    }
  }

  removeSymbol(symbol: string): void {
    this.watchedSymbols.update((list) => list.filter((s) => s !== symbol));
    this.quoteBySymbol.update((quotes) => {
      const remaining = { ...quotes };
      delete remaining[symbol];
      return remaining;
    });
    this.restartStream();
  }

  retry(): void {
    this.status.reload();
    this.restartStream();
  }

  private restartStream(): void {
    this.streamSubscription?.unsubscribe();
    this.streamSubscription = null;

    const symbols = this.watchedSymbols();
    if (!symbols.length) {
      this.connectionState.set('idle');
      this.quoteBySymbol.set({});
      return;
    }

    this.connectionState.set('connecting');
    this.streamSubscription = this.streamingApi
      .streamQuotes(symbols)
      .pipe(
        retry({
          delay: (_error, retryCount) => {
            this.connectionState.set('reconnecting');
            const backoffMs = Math.min(1000 * 2 ** Math.min(retryCount - 1, 4), 15_000);
            return timer(backoffMs);
          },
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (quote) => {
          this.quoteBySymbol.update((quotes) => ({ ...quotes, [quote.symbol]: quote }));
          this.lastUpdated.set(new Date());
          this.connectionState.set('connected');
        },
        error: () => this.connectionState.set('error'),
      });
  }
}
