import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { toDisplayError } from '../../../core/api/api-exception';
import { CompanyApi } from '../../../core/api/company-api';
import { FinancialPeriodValue } from '../../../core/models/company.models';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { FinancialMetricCard } from '../../../shared/components/financial-metric-card/financial-metric-card';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../../shared/components/market-data-table/market-data-table';
import { formatCompact, formatEpochDate } from '../../../shared/utils/format';

@Component({
  selector: 'app-company-financials-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState, EndpointHeader, ErrorState, FinancialMetricCard, LoadingSkeleton, MarketDataTable],
  templateUrl: './company-financials-page.html',
})
export class CompanyFinancialsPage {
  readonly symbol = input.required<string>();

  private readonly companyApi = inject(CompanyApi);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly period = signal<'annual' | 'quarterly'>('annual');

  protected readonly financials = rxResource({
    params: () => ({ symbol: this.symbol(), period: this.period() }),
    stream: ({ params }) => this.companyApi.getFinancials(params.symbol, params.period),
  });

  constructor() {
    effect(() => this.currentSymbol.set(this.symbol()));
  }

  protected readonly apiError = computed(() => toDisplayError(this.financials.error()));

  protected readonly additionalMetricsEntries = computed(() => Object.entries(this.financials.value()?.additionalMetrics ?? {}));

  protected readonly columns: TableColumn<FinancialPeriodValue>[] = [
    { key: 'fiscalPeriod', label: 'Period End', format: (r) => formatEpochDate(r.asOfEpoch) },
    { key: 'value', label: 'Value', align: 'right', format: (r) => formatCompact(r.value) },
    { key: 'currency', label: 'Currency' },
  ];

  protected readonly rowKeyFn = (row: FinancialPeriodValue): string => `${row.fiscalPeriod}`;

  latest(values: FinancialPeriodValue[]): FinancialPeriodValue | null {
    return values.length ? values[values.length - 1] : null;
  }

  trendOf(values: FinancialPeriodValue[]): 'up' | 'down' | 'flat' {
    if (values.length < 2) return 'flat';
    const last = values[values.length - 1].value ?? 0;
    const prior = values[values.length - 2].value ?? 0;
    return last > prior ? 'up' : last < prior ? 'down' : 'flat';
  }

  readonly formatCompact = formatCompact;

  retry(): void {
    this.financials.reload();
  }
}
