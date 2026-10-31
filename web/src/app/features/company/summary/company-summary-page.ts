import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { toDisplayError } from '../../../core/api/api-exception';
import { CompanyApi } from '../../../core/api/company-api';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { DataFreshnessIndicator } from '../../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { formatCompact, formatNumber, formatPercent } from '../../../shared/utils/format';

@Component({
  selector: 'app-company-summary-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataFreshnessIndicator, EndpointHeader, ErrorState, LoadingSkeleton, RouterLink],
  templateUrl: './company-summary-page.html',
})
export class CompanySummaryPage {
  readonly symbol = input.required<string>();

  private readonly companyApi = inject(CompanyApi);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly summary = rxResource({
    params: () => this.symbol(),
    stream: ({ params }) => this.companyApi.getSummary(params),
  });

  constructor() {
    effect(() => this.currentSymbol.set(this.symbol()));
  }

  protected readonly apiError = computed(() => toDisplayError(this.summary.error()));
  protected readonly priceMovePercent = computed(() => {
    const summary = this.summary.value();
    if (!summary || summary.regularMarketPrice === null || summary.previousClose === null || summary.previousClose === 0) {
      return null;
    }
    return ((summary.regularMarketPrice - summary.previousClose) / summary.previousClose) * 100;
  });

  readonly formatNumber = formatNumber;
  readonly formatPercent = formatPercent;
  readonly formatCompact = formatCompact;

  retry(): void {
    this.summary.reload();
  }
}
