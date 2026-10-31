import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EndpointStatus } from '../../../core/models/api.models';

const LABELS: Record<EndpointStatus, string> = {
  VERIFIED: 'Verified',
  AVAILABLE_WITH_LIMITATIONS: 'Limited',
  EXPERIMENTAL: 'Experimental',
  UNAVAILABLE: 'Unavailable',
};

const CLASSES: Record<EndpointStatus, string> = {
  VERIFIED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  AVAILABLE_WITH_LIMITATIONS: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  EXPERIMENTAL: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  UNAVAILABLE: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};

@Component({
  selector: 'app-api-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './api-status-badge.html',
})
export class ApiStatusBadge {
  readonly status = input.required<EndpointStatus>();
  protected readonly label = computed(() => LABELS[this.status()]);
  protected readonly classes = computed(() => CLASSES[this.status()]);
}
