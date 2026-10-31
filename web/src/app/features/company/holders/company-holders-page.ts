import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { toDisplayError } from '../../../core/api/api-exception';
import { CompanyApi } from '../../../core/api/company-api';
import { MajorHolder } from '../../../core/models/company.models';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { FinancialMetricCard } from '../../../shared/components/financial-metric-card/financial-metric-card';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../../shared/components/market-data-table/market-data-table';
import { formatCompact, formatEpochDate, formatPercent } from '../../../shared/utils/format';

@Component({
  selector: 'app-company-holders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState, EndpointHeader, ErrorState, FinancialMetricCard, LoadingSkeleton, MarketDataTable],
  templateUrl: './company-holders-page.html',
})
export class CompanyHoldersPage {
  readonly symbol = input.required<string>();

  private readonly companyApi = inject(CompanyApi);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly holders = rxResource({
    params: () => this.symbol(),
    stream: ({ params }) => this.companyApi.getHolders(params),
  });

  constructor() {
    effect(() => this.currentSymbol.set(this.symbol()));
  }

  protected readonly apiError = computed(() => toDisplayError(this.holders.error()));

  protected readonly columns: TableColumn<MajorHolder>[] = [
    { key: 'organization', label: 'Organization' },
    { key: 'sharesHeld', label: 'Shares Held', align: 'right', format: (r) => formatCompact(r.sharesHeld) },
    { key: 'percentHeld', label: '% Held', align: 'right', format: (r) => formatPercent((r.percentHeld ?? 0) * 100) },
    { key: 'reportDateEpoch', label: 'Report Date', format: (r) => formatEpochDate(r.reportDateEpoch) },
  ];

  protected readonly rowKeyFn = (row: MajorHolder): string => `${row.organization}-${row.reportDateEpoch}`;

  readonly formatPercent = formatPercent;

  retry(): void {
    this.holders.reload();
  }
}
