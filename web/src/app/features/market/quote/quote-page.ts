import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { toDisplayError } from '../../../core/api/api-exception';
import { CompanyApi } from '../../../core/api/company-api';
import { QuoteApi } from '../../../core/api/quote-api';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { DataFreshnessIndicator } from '../../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { FinancialMetricCard } from '../../../shared/components/financial-metric-card/financial-metric-card';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { SymbolSearch } from '../../../shared/components/symbol-search/symbol-search';
import { formatCompact, formatEpochSeconds, formatNumber, formatPercent } from '../../../shared/utils/format';

@Component({
  selector: 'app-quote-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataFreshnessIndicator, EmptyState, EndpointHeader, ErrorState, FinancialMetricCard, LoadingSkeleton, SymbolSearch],
  templateUrl: './quote-page.html',
})
export class QuotePage {
  private readonly quoteApi = inject(QuoteApi);
  private readonly companyApi = inject(CompanyApi);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly symbol = signal(this.currentSymbol.symbol());

  protected readonly quote = rxResource({
    params: () => this.symbol(),
    stream: ({ params }) => this.quoteApi.getQuote(params),
  });

  /** Optional enrichment: quote data remains usable if a profile is unavailable. */
  protected readonly profile = rxResource({
    params: () => this.symbol(),
    stream: ({ params }) => this.companyApi.getProfile(params),
  });

  protected readonly apiError = computed(() => toDisplayError(this.quote.error()));

  protected readonly changeTrend = computed<'up' | 'down' | 'flat'>(() => {
    const change = this.quote.value()?.change ?? 0;
    return change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  });

  readonly formatNumber = formatNumber;
  readonly formatPercent = formatPercent;
  readonly formatCompact = formatCompact;
  readonly formatEpochSeconds = formatEpochSeconds;

  onSymbolSelected(symbol: string): void {
    this.symbol.set(symbol);
    this.currentSymbol.set(symbol);
  }

  retry(): void {
    this.quote.reload();
  }
}
