import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { toDisplayError } from '../../../core/api/api-exception';
import { MarketApi } from '../../../core/api/market-api';
import { TrendingSymbol } from '../../../core/models/market.models';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { DataFreshnessIndicator } from '../../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../../shared/components/market-data-table/market-data-table';
import { formatNumber, formatPercent } from '../../../shared/utils/format';

const REGIONS = ['US', 'GB', 'IN', 'CA', 'AU', 'DE', 'FR', 'JP', 'HK', 'SG'];

@Component({
  selector: 'app-trending-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DataFreshnessIndicator, EmptyState, EndpointHeader, ErrorState, LoadingSkeleton, MarketDataTable],
  templateUrl: './trending-page.html',
})
export class TrendingPage {
  private readonly marketApi = inject(MarketApi);
  private readonly router = inject(Router);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly regions = REGIONS;
  protected readonly region = signal('US');

  protected readonly trending = rxResource({
    params: () => this.region(),
    stream: ({ params }) => this.marketApi.getTrending(params),
  });

  protected readonly apiError = computed(() => toDisplayError(this.trending.error()));

  protected readonly columns: TableColumn<TrendingSymbol>[] = [
    { key: 'symbol', label: 'Symbol' },
    { key: 'shortName', label: 'Name' },
    { key: 'regularMarketPrice', label: 'Price', align: 'right', format: (r) => formatNumber(r.regularMarketPrice) },
    { key: 'changePercent', label: 'Change %', align: 'right', format: (r) => formatPercent(r.changePercent) },
  ];

  protected readonly rowKeyFn = (row: TrendingSymbol): string => row.symbol;

  viewSymbol(symbol: string): void {
    this.currentSymbol.set(symbol);
    this.router.navigate(['/asset', symbol]);
  }

  retry(): void {
    this.trending.reload();
  }
}
