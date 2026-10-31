import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { toDisplayError } from '../../../core/api/api-exception';
import { CompanyApi } from '../../../core/api/company-api';
import { OptionContract } from '../../../core/models/company.models';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { FinancialMetricCard } from '../../../shared/components/financial-metric-card/financial-metric-card';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../../shared/components/market-data-table/market-data-table';
import { formatCompact, formatEpochDate, formatNumber, formatPercent } from '../../../shared/utils/format';

@Component({
  selector: 'app-company-options-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, EmptyState, EndpointHeader, ErrorState, FinancialMetricCard, LoadingSkeleton, MarketDataTable],
  templateUrl: './company-options-page.html',
})
export class CompanyOptionsPage {
  readonly symbol = input.required<string>();

  private readonly companyApi = inject(CompanyApi);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly selectedExpiration = signal<number | undefined>(undefined);

  protected readonly options = rxResource({
    params: () => ({ symbol: this.symbol(), expiration: this.selectedExpiration() }),
    stream: ({ params }) => this.companyApi.getOptions(params.symbol, params.expiration),
  });

  constructor() {
    effect(() => this.currentSymbol.set(this.symbol()));
  }

  protected readonly apiError = computed(() => toDisplayError(this.options.error()));

  protected readonly columns: TableColumn<OptionContract>[] = [
    { key: 'contractSymbol', label: 'Contract' },
    { key: 'strike', label: 'Strike', align: 'right', format: (r) => formatNumber(r.strike) },
    { key: 'lastPrice', label: 'Last', align: 'right', format: (r) => formatNumber(r.lastPrice) },
    { key: 'bid', label: 'Bid', align: 'right', format: (r) => formatNumber(r.bid) },
    { key: 'ask', label: 'Ask', align: 'right', format: (r) => formatNumber(r.ask) },
    { key: 'volume', label: 'Volume', align: 'right', format: (r) => formatCompact(r.volume) },
    { key: 'openInterest', label: 'Open Int.', align: 'right', format: (r) => formatCompact(r.openInterest) },
    { key: 'impliedVolatility', label: 'IV', align: 'right', format: (r) => formatPercent((r.impliedVolatility ?? 0) * 100) },
  ];

  protected readonly rowKeyFn = (row: OptionContract): string => row.contractSymbol ?? Math.random().toString();

  readonly formatEpochDate = formatEpochDate;
  readonly formatNumber = formatNumber;

  retry(): void {
    this.options.reload();
  }
}
