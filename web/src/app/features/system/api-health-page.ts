import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { toDisplayError } from '../../core/api/api-exception';
import { HealthApi } from '../../core/api/health-api';
import { EndpointHealth } from '../../core/models/api.models';
import { ApiStatusBadge } from '../../shared/components/api-status-badge/api-status-badge';
import { EndpointHeader } from '../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../shared/components/market-data-table/market-data-table';
import { formatEpochSeconds } from '../../shared/utils/format';

@Component({
  selector: 'app-api-health-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, ApiStatusBadge, EndpointHeader, ErrorState, LoadingSkeleton, MarketDataTable],
  templateUrl: './api-health-page.html',
})
export class ApiHealthPage {
  private readonly healthApi = inject(HealthApi);

  protected readonly health = rxResource({ stream: () => this.healthApi.getSystemHealth() });

  protected readonly apiError = computed(() => toDisplayError(this.health.error()));

  protected readonly columns: TableColumn<EndpointHealth>[] = [
    { key: 'name', label: 'Endpoint' },
    { key: 'applicationRoute', label: 'Application Route' },
    { key: 'upstreamRoute', label: 'Upstream Route' },
    { key: 'requiresAuthentication', label: 'Auth', format: (r) => (r.requiresAuthentication ? 'Yes' : 'No') },
    { key: 'lastHttpStatus', label: 'Last Status', align: 'right', format: (r) => (r.lastHttpStatus ? String(r.lastHttpStatus) : '—') },
    { key: 'lastResponseDurationMs', label: 'Duration (ms)', align: 'right', format: (r) => (r.lastResponseDurationMs ? String(r.lastResponseDurationMs) : '—') },
    { key: 'lastAttempt', label: 'Last Attempt', format: (r) => (r.lastAttempt ? new Date(r.lastAttempt).toLocaleString() : 'never') },
  ];

  protected readonly rowKeyFn = (row: EndpointHealth): string => row.name;

  readonly formatEpochSeconds = formatEpochSeconds;

  refresh(): void {
    this.health.reload();
  }
}
