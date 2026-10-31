import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ApiCallRecord } from '../../../core/models/api.models';

@Component({
  selector: 'app-request-inspector',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  templateUrl: './request-inspector.html',
})
export class RequestInspector {
  readonly record = input<ApiCallRecord | null>(null);

  protected readonly queryEntries = computed(() => Object.entries(this.record()?.queryParams ?? {}));

  protected readonly statusClasses = computed(() => {
    const status = this.record()?.status;
    if (status === null || status === undefined) return 'bg-slate-100 text-slate-600';
    if (status >= 200 && status < 300) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300';
    if (status >= 400) return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
  });
}
