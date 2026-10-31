import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { toDisplayError } from '../../../core/api/api-exception';
import { MarketApi } from '../../../core/api/market-api';
import { DataFreshnessIndicator } from '../../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { FinancialMetricCard } from '../../../shared/components/financial-metric-card/financial-metric-card';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { formatEpochSeconds } from '../../../shared/utils/format';

@Component({
  selector: 'app-time-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataFreshnessIndicator, EndpointHeader, ErrorState, FinancialMetricCard, LoadingSkeleton],
  templateUrl: './time-page.html',
})
export class TimePage {
  private readonly marketApi = inject(MarketApi);

  private readonly tick = signal(0);

  protected readonly time = rxResource({
    params: () => this.tick(),
    stream: () => this.marketApi.getTime(),
  });

  protected readonly apiError = computed(() => toDisplayError(this.time.error()));

  readonly formatEpochSeconds = formatEpochSeconds;

  refresh(): void {
    this.tick.update((v) => v + 1);
  }
}
