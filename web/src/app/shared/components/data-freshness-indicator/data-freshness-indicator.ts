import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ResponseMetadata } from '../../../core/models/api.models';

@Component({
  selector: 'app-data-freshness-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-freshness-indicator.html',
})
export class DataFreshnessIndicator {
  readonly metadata = input.required<ResponseMetadata>();

  protected readonly fetchedAtLabel = computed(() => {
    const date = new Date(this.metadata().fetchedAt);
    if (Number.isNaN(date.getTime())) {
      return 'unknown';
    }
    const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
    if (seconds < 5) return 'just now';
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.round(minutes / 60);
    return `${hours}h ago`;
  });
}
