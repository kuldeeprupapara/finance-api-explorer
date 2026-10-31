import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import {
  LucideChevronDown,
  LucideChevronUp,
  LucideClipboard,
  LucideClipboardCheck,
  LucideDownload,
  LucideSearch,
} from '@lucide/angular';
import { downloadJson } from '../../utils/csv-export';
import { jsonContains, redactSensitive } from '../../utils/json-utils';

@Component({
  selector: 'app-json-response-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    LucideChevronDown,
    LucideChevronUp,
    LucideClipboard,
    LucideClipboardCheck,
    LucideDownload,
    LucideSearch,
  ],
  templateUrl: './json-response-viewer.html',
})
export class JsonResponseViewer {
  readonly data = input.required<unknown>();
  readonly filename = input('response.json');

  protected readonly mode = signal<'formatted' | 'raw'>('formatted');
  protected readonly expanded = signal(true);
  protected readonly searchTerm = signal('');
  protected readonly copied = signal(false);

  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  private copiedTimeoutId: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.copiedTimeoutId));
  }

  private readonly redacted = computed(() => redactSensitive(this.data()));

  protected readonly text = computed(() =>
    this.mode() === 'formatted'
      ? JSON.stringify(this.redacted(), null, 2)
      : JSON.stringify(this.redacted()),
  );

  protected readonly hasMatch = computed(() =>
    this.searchTerm() ? jsonContains(this.redacted(), this.searchTerm()) : true,
  );

  protected readonly highlightedHtml = computed(() => {
    const escaped = escapeHtml(this.text());
    const term = this.searchTerm().trim();
    if (!term) {
      return this.sanitizer.bypassSecurityTrustHtml(escaped);
    }
    const pattern = new RegExp(escapeRegExp(escapeHtml(term)), 'gi');
    return this.sanitizer.bypassSecurityTrustHtml(
      escaped.replace(pattern, (match) => `<mark class="bg-amber-300/70 dark:bg-amber-500/40">${match}</mark>`),
    );
  });

  toggleMode(): void {
    this.mode.update((m) => (m === 'formatted' ? 'raw' : 'formatted'));
  }

  toggleExpanded(): void {
    this.expanded.update((v) => !v);
  }

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.text());
    this.copied.set(true);
    clearTimeout(this.copiedTimeoutId);
    this.copiedTimeoutId = setTimeout(() => this.copied.set(false), 1500);
  }

  download(): void {
    downloadJson(this.filename(), this.redacted());
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
