import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { retry, Subscription, timer } from 'rxjs';
import { QuoteApi } from '../../../core/api/quote-api';
import { StreamingApi } from '../../../core/api/streaming-api';
import { StockQuote } from '../../../core/models/market.models';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../../shared/components/market-data-table/market-data-table';
import { SymbolSearch } from '../../../shared/components/symbol-search/symbol-search';
import { formatCompact, formatNumber, formatPercent } from '../../../shared/utils/format';

const DEFAULT_SYMBOLS = ['AAPL', 'MSFT', 'GOOGL'];

@Component({
  selector: 'app-quotes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, EmptyState, EndpointHeader, LoadingSkeleton, MarketDataTable, SymbolSearch],
  templateUrl: './quotes-page.html',
})
export class QuotesPage {
  private readonly streamingApi = inject(StreamingApi);
  private readonly quoteApi = inject(QuoteApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly currentSymbol = inject(CurrentSymbol);
  private readonly router = inject(Router);
  private streamSubscription: Subscription | null = null;
  private snapshotSubscription: Subscription | null = null;

  protected readonly symbols = signal<string[]>(DEFAULT_SYMBOLS);
  private readonly quoteBySymbol = signal<Record<string, StockQuote>>({});
  protected readonly quotes = computed(() =>
    this.symbols()
      .map((symbol) => this.quoteBySymbol()[symbol])
      .filter((quote): quote is StockQuote => Boolean(quote)),
  );
  protected readonly connectionState = signal<'connecting' | 'connected' | 'reconnecting' | 'error'>('connecting');
  protected readonly lastUpdated = signal<Date | null>(null);
  readonly formatCompact = formatCompact;
  readonly formatNumber = formatNumber;
  readonly formatPercent = formatPercent;

  protected readonly columns: TableColumn<StockQuote>[] = [
    { key: 'symbol', label: 'Symbol', cellClass: () => 'font-sans font-bold text-violet-700 dark:text-violet-300' },
    { key: 'shortName', label: 'Name', cellClass: () => 'font-sans text-slate-600 dark:text-slate-300' },
    { key: 'regularMarketPrice', label: 'Price', align: 'right', format: (q) => formatNumber(q.regularMarketPrice), cellClass: priceClass },
    { key: 'change', label: 'Change', align: 'right', format: (q) => signedNumber(q.change), cellClass: changeClass },
    { key: 'changePercent', label: 'Change %', align: 'right', format: (q) => signedPercent(q.changePercent), cellClass: changeClass },
    { key: 'updated', label: 'Updated', align: 'right', format: quoteUpdated, sortValue: (q) => q.regularMarketTime },
    { key: 'volume', label: 'Volume', align: 'right', format: (q) => formatCompact(q.volume) },
    { key: 'marketState', label: 'Market', cellClass: marketStateClass },
  ];
  protected readonly rowKeyFn = (quote: StockQuote): string => quote.symbol;

  constructor() {
    this.restartStream();
  }

  addSymbol(symbol: string): void {
    const normalized = symbol.trim().toUpperCase();
    if (!normalized || this.symbols().includes(normalized)) {
      return;
    }
    this.symbols.update((list) => [...list, normalized]);
    this.restartStream();
  }

  removeSymbol(symbol: string): void {
    this.symbols.update((list) => list.filter((s) => s !== symbol));
    this.quoteBySymbol.update((quotes) => {
      const remaining = { ...quotes };
      delete remaining[symbol];
      return remaining;
    });
    this.restartStream();
  }

  retry(): void {
    this.restartStream();
  }

  refresh(): void {
    this.restartStream();
  }

  openQuote(quote: StockQuote): void {
    this.currentSymbol.set(quote.symbol);
    this.router.navigate(['/market/quote']);
  }

  private restartStream(): void {
    this.streamSubscription?.unsubscribe();
    this.snapshotSubscription?.unsubscribe();
    const symbols = this.symbols();
    if (!symbols.length) {
      this.quoteBySymbol.set({});
      return;
    }

    this.connectionState.set('connecting');
    // A page load/manual refresh deliberately bypasses the short REST cache so the
    // table is populated immediately. The SSE stream owns every update afterwards.
    this.snapshotSubscription = this.quoteApi
      .getQuotes(symbols, true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (quotes) => {
          this.quoteBySymbol.update((current) => ({
            ...current,
            ...Object.fromEntries(quotes.map((quote) => [quote.symbol, quote])),
          }));
          this.lastUpdated.set(new Date());
        },
      });

    this.streamSubscription = this.streamingApi
      .streamQuotes(symbols)
      .pipe(
        retry({
          delay: (_error, retryCount) => {
            this.connectionState.set('reconnecting');
            return timer(Math.min(1000 * 2 ** Math.min(retryCount - 1, 4), 15_000));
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

function signedNumber(value: number | null): string {
  return value === null ? '—' : `${value >= 0 ? '+' : ''}${formatNumber(value)}`;
}

function signedPercent(value: number | null): string {
  return value === null ? '—' : `${value >= 0 ? '+' : ''}${formatPercent(value)}`;
}

function quoteUpdated(quote: StockQuote): string {
  const timestamp = quote.regularMarketTime;
  if (timestamp === null) return 'Live';
  const milliseconds = timestamp < 1_000_000_000_000 ? timestamp * 1_000 : timestamp;
  return new Date(milliseconds).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function priceClass(quote: StockQuote): string {
  if ((quote.change ?? 0) > 0) return 'font-semibold text-emerald-700 dark:text-emerald-300';
  if ((quote.change ?? 0) < 0) return 'font-semibold text-rose-700 dark:text-rose-300';
  return 'font-semibold text-slate-900 dark:text-white';
}

function changeClass(quote: StockQuote): string {
  if ((quote.change ?? 0) > 0) return 'font-semibold text-emerald-700 dark:text-emerald-300';
  if ((quote.change ?? 0) < 0) return 'font-semibold text-rose-700 dark:text-rose-300';
  return 'text-slate-500 dark:text-slate-400';
}

function marketStateClass(quote: StockQuote): string {
  if (quote.marketState === 'REGULAR') return 'font-sans font-semibold text-emerald-700 dark:text-emerald-300';
  if (quote.marketState === 'PRE' || quote.marketState === 'POST') return 'font-sans font-semibold text-amber-700 dark:text-amber-300';
  return 'font-sans font-medium text-slate-500 dark:text-slate-400';
}
