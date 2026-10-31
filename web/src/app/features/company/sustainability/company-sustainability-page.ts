import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { toDisplayError } from '../../../core/api/api-exception';
import { CompanyApi } from '../../../core/api/company-api';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { DataFreshnessIndicator } from '../../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { FinancialMetricCard } from '../../../shared/components/financial-metric-card/financial-metric-card';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { formatEpochDate, formatNumber } from '../../../shared/utils/format';

@Component({
  selector: 'app-company-sustainability-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataFreshnessIndicator, EmptyState, EndpointHeader, ErrorState, FinancialMetricCard, LoadingSkeleton],
  templateUrl: './company-sustainability-page.html',
})
export class CompanySustainabilityPage {
  readonly symbol = input.required<string>();

  private readonly companyApi = inject(CompanyApi);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly sustainability = rxResource({
    params: () => this.symbol(),
    stream: ({ params }) => this.companyApi.getSustainability(params),
  });

  constructor() {
    effect(() => this.currentSymbol.set(this.symbol()));
  }

  protected readonly apiError = computed(() => toDisplayError(this.sustainability.error()));

  protected readonly hasAnyScore = computed(() => {
    const s = this.sustainability.value();
    return !!s && (s.totalEsg !== null || s.environmentScore !== null || s.socialScore !== null || s.governanceScore !== null);
  });

  readonly formatNumber = formatNumber;
  readonly formatEpochDate = formatEpochDate;

  retry(): void {
    this.sustainability.reload();
  }
}
