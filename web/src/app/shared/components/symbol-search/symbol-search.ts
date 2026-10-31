import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { LucideClock, LucideSearch } from '@lucide/angular';
import { Subject, catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { SearchApi } from '../../../core/api/search-api';
import { SearchResultItem } from '../../../core/models/market.models';
import { RecentSearches } from '../../../core/services/recent-searches';

@Component({
  selector: 'app-symbol-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, LucideClock, LucideSearch],
  templateUrl: './symbol-search.html',
})
export class SymbolSearch {
  private readonly searchApi = inject(SearchApi);
  protected readonly recentSearches = inject(RecentSearches);

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.blurTimeoutId));
  }

  readonly placeholder = input('Search symbol (e.g. AAPL, RELIANCE.NS)');
  readonly symbolSelected = output<SearchResultItem>();

  protected readonly query = signal('');
  protected readonly isOpen = signal(false);
  protected readonly activeIndex = signal(-1);
  protected readonly isLoading = signal(false);

  private readonly inputEl = viewChild<ElementRef<HTMLInputElement>>('inputRef');
  private readonly query$ = new Subject<string>();
  private readonly destroyRef = inject(DestroyRef);
  private blurTimeoutId: ReturnType<typeof setTimeout> | undefined;

  protected readonly items = toSignal(
    this.query$.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      tap(() => this.isLoading.set(true)),
      switchMap((q) => {
        if (!q.trim()) {
          return of<SearchResultItem[]>([]);
        }
        return this.searchApi.search(q, 8).pipe(
          map((result) => result.items),
          catchError(() => of<SearchResultItem[]>([])),
        );
      }),
      tap(() => this.isLoading.set(false)),
    ),
    { initialValue: [] as SearchResultItem[] },
  );

  onInput(value: string): void {
    this.query.set(value);
    this.isOpen.set(true);
    this.activeIndex.set(-1);
    this.query$.next(value);
  }

  onFocus(): void {
    this.isOpen.set(true);
  }

  onBlur(): void {
    // allow click events on options to register before closing
    clearTimeout(this.blurTimeoutId);
    this.blurTimeoutId = setTimeout(() => this.isOpen.set(false), 150);
  }

  onKeydown(event: KeyboardEvent): void {
    const items = this.items();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex.update((i) => Math.min(i + 1, items.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex.update((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      const active = items[this.activeIndex()];
      if (active) {
        this.select(active);
      }
    } else if (event.key === 'Escape') {
      this.isOpen.set(false);
    }
  }

  select(item: SearchResultItem): void {
    this.recentSearches.add(item.symbol, item.longName ?? item.shortName ?? item.symbol);
    this.symbolSelected.emit(item);
    this.query.set('');
    this.isOpen.set(false);
    this.inputEl()?.nativeElement.blur();
  }

  selectRecent(symbol: string, label: string): void {
    this.select({ symbol, shortName: label, longName: label, exchange: null, quoteType: null, typeDisplay: null });
  }
}
