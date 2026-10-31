import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, of } from 'rxjs';
import { toDisplayError } from '../../../core/api/api-exception';
import { SearchApi } from '../../../core/api/search-api';
import { SearchResult, SearchResultItem } from '../../../core/models/market.models';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { RecentSearches } from '../../../core/services/recent-searches';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';

@Component({
  selector: 'app-search-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, EmptyState, EndpointHeader, ErrorState, LoadingSkeleton],
  templateUrl: './search-page.html',
})
export class SearchPage {
  private readonly searchApi = inject(SearchApi);
  private readonly router = inject(Router);
  private readonly currentSymbol = inject(CurrentSymbol);
  protected readonly recentSearches = inject(RecentSearches);

  protected readonly inputValue = signal('');
  protected readonly activeIndex = signal(-1);

  private readonly input$ = new Subject<string>();
  private readonly debouncedQuery = toSignal(
    this.input$.pipe(debounceTime(300), distinctUntilChanged()),
    { initialValue: '' },
  );

  protected readonly search = rxResource({
    params: () => this.debouncedQuery(),
    stream: ({ params }) =>
      params.trim()
        ? this.searchApi.search(params, 15)
        : of<SearchResult>({ query: params, items: [], metadata: { source: 'REAL', fetchedAt: new Date().toISOString(), cached: false, stale: false } }),
  });

  protected readonly apiError = computed(() => toDisplayError(this.search.error()));

  onInput(value: string): void {
    this.inputValue.set(value);
    this.activeIndex.set(-1);
    this.input$.next(value);
  }

  onKeydown(event: KeyboardEvent): void {
    const items = this.search.value()?.items ?? [];
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex.update((i) => Math.min(i + 1, items.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex.update((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      const item = items[this.activeIndex()];
      if (item) {
        this.go(item);
      }
    }
  }

  go(item: SearchResultItem): void {
    this.recentSearches.add(item.symbol, item.longName ?? item.shortName ?? item.symbol);
    this.currentSymbol.set(item.symbol);
    this.router.navigate(['/asset', item.symbol]);
  }

  retry(): void {
    this.search.reload();
  }
}
