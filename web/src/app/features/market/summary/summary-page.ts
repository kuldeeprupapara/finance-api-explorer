import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { toDisplayError } from '../../../core/api/api-exception';
import { MarketApi } from '../../../core/api/market-api';
import { MarketIndex } from '../../../core/models/market.models';
import { DataFreshnessIndicator } from '../../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../../shared/components/market-data-table/market-data-table';
import { formatNumber, formatPercent } from '../../../shared/utils/format';

const REGIONS = ['US', 'GB', 'IN', 'CA', 'AU', 'DE', 'FR', 'JP', 'HK', 'SG'];

@Component({
  selector: 'app-summary-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, DataFreshnessIndicator, EmptyState, EndpointHeader, ErrorState, LoadingSkeleton, MarketDataTable],
  templateUrl: './summary-page.html',
})
export class SummaryPage {
  private readonly marketApi = inject(MarketApi);

  protected readonly regions = REGIONS;
  protected readonly region = signal('US');

  protected readonly summary = rxResource({
    params: () => this.region(),
    stream: ({ params }) => this.marketApi.getSummary(params),
  });

  protected readonly apiError = computed(() => toDisplayError(this.summary.error()));

  protected readonly columns: TableColumn<MarketIndex>[] = [
    { key: 'symbol', label: 'Symbol' },
    { key: 'shortName', label: 'Name' },
    { key: 'regularMarketPrice', label: 'Price', align: 'right', format: (r) => formatNumber(r.regularMarketPrice) },
    { key: 'change', label: 'Change', align: 'right', format: (r) => formatNumber(r.change) },
    { key: 'changePercent', label: 'Change %', align: 'right', format: (r) => formatPercent(r.changePercent) },
    { key: 'marketState', label: 'State' },
  ];

  protected readonly rowKeyFn = (row: MarketIndex): string => row.symbol;

  retry(): void {
    this.summary.reload();
  }
}
