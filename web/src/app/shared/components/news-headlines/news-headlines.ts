import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { NewsFeed, NewsHeadline } from '../../../core/models/news.models';

@Component({
  selector: 'app-news-headlines',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div
        [class]="
          variant() === 'featured' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-3'
        "
      >
        @for (n of skeletons; track n) {
          <div
            class="animate-pulse overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
            [class]="variant() === 'featured' ? '' : 'flex gap-3 p-2'"
          >
            <div
              class="bg-slate-200 dark:bg-slate-800"
              [class]="variant() === 'featured' ? 'h-36 w-full' : 'h-14 w-20 shrink-0 rounded-lg'"
            ></div>
            <div class="flex-1 space-y-2" [class]="variant() === 'featured' ? 'p-4' : 'py-1'">
              <div class="h-3 w-11/12 rounded bg-slate-200 dark:bg-slate-800"></div>
              <div class="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800"></div>
            </div>
          </div>
        }
      </div>
    } @else if (!items().length) {
      <p class="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
        No recent headlines are available from the source.
      </p>
    } @else {
      @if (hero(); as h) {
        <a
          [attr.href]="link(h)"
          target="_blank"
          rel="noopener noreferrer"
          class="group mb-4 grid overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:border-violet-400 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-violet-500 md:grid-cols-5"
        >
          <div class="relative h-52 md:col-span-2 md:h-full md:min-h-56">
            @if (imageOf(h); as src) {
              <img
                [src]="src"
                alt=""
                loading="lazy"
                referrerpolicy="no-referrer"
                (error)="onImgError(h)"
                class="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            } @else {
              <div
                class="absolute inset-0 grid place-items-center bg-gradient-to-br from-violet-600/40 via-slate-800 to-slate-900"
              >
                <span class="text-5xl font-black text-white/70">{{ initial(h) }}</span>
              </div>
            }
          </div>
          <div class="flex flex-col justify-center p-5 md:col-span-3">
            <div class="mb-2 flex flex-wrap items-center gap-2 text-xs">
              <span
                class="rounded bg-violet-100 px-2 py-0.5 font-semibold text-violet-800 dark:bg-violet-950/60 dark:text-violet-200"
                >{{ h.publisher }}</span
              >
              <time
                class="text-slate-500 dark:text-slate-400"
                [attr.title]="fullDate(h.publishedAtEpoch)"
                >{{ ago(h.publishedAtEpoch) }}</time
              >
            </div>
            <h3
              class="text-xl font-bold leading-snug text-slate-950 group-hover:text-violet-600 dark:text-white dark:group-hover:text-violet-300"
            >
              {{ h.title }}
            </h3>
            @if (h.relatedSymbols.length) {
              <div class="mt-3 flex flex-wrap gap-1.5">
                @for (s of h.relatedSymbols.slice(0, 4); track s) {
                  <span
                    class="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >{{ s }}</span
                  >
                }
              </div>
            }
          </div>
        </a>
      }

      @if (variant() === 'featured') {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (h of rest(); track h.id) {
            <a
              [attr.href]="link(h)"
              target="_blank"
              rel="noopener noreferrer"
              class="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:-translate-y-0.5 hover:border-violet-400 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-violet-500"
            >
              <div class="relative h-36 w-full overflow-hidden">
                @if (imageOf(h); as src) {
                  <img
                    [src]="src"
                    alt=""
                    loading="lazy"
                    referrerpolicy="no-referrer"
                    (error)="onImgError(h)"
                    class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                } @else {
                  <div
                    class="grid h-full w-full place-items-center bg-gradient-to-br from-violet-600/30 via-slate-800 to-slate-900"
                  >
                    <span class="text-4xl font-black text-white/60">{{ initial(h) }}</span>
                  </div>
                }
              </div>
              <div class="flex flex-1 flex-col p-4">
                <h3
                  class="line-clamp-3 text-sm font-semibold leading-snug text-slate-900 group-hover:text-violet-600 dark:text-slate-100 dark:group-hover:text-violet-300"
                >
                  {{ h.title }}
                </h3>
                <div
                  class="mt-auto flex items-center gap-2 pt-3 text-xs text-slate-500 dark:text-slate-400"
                >
                  <span class="truncate font-medium text-slate-600 dark:text-slate-300">{{
                    h.publisher
                  }}</span>
                  <span aria-hidden="true">·</span>
                  <time class="shrink-0" [attr.title]="fullDate(h.publishedAtEpoch)">{{
                    ago(h.publishedAtEpoch)
                  }}</time>
                </div>
              </div>
            </a>
          }
        </div>
      } @else {
        <ul class="divide-y divide-slate-200 dark:divide-slate-800">
          @for (h of rest(); track h.id) {
            <li>
              <a
                [attr.href]="link(h)"
                target="_blank"
                rel="noopener noreferrer"
                class="group flex gap-3 rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800/60"
              >
                <div class="h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                  @if (imageOf(h); as src) {
                    <img
                      [src]="src"
                      alt=""
                      loading="lazy"
                      referrerpolicy="no-referrer"
                      (error)="onImgError(h)"
                      class="h-full w-full object-cover"
                    />
                  } @else {
                    <div
                      class="grid h-full w-full place-items-center bg-gradient-to-br from-violet-600/30 via-slate-800 to-slate-900"
                    >
                      <span class="text-xl font-black text-white/60">{{ initial(h) }}</span>
                    </div>
                  }
                </div>
                <div class="min-w-0 flex-1">
                  <h3
                    class="line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900 group-hover:text-violet-600 dark:text-slate-100 dark:group-hover:text-violet-300"
                  >
                    {{ h.title }}
                  </h3>
                  <p class="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    <time [attr.title]="fullDate(h.publishedAtEpoch)">{{
                      ago(h.publishedAtEpoch)
                    }}</time>
                    · {{ h.publisher }}
                  </p>
                </div>
              </a>
            </li>
          }
        </ul>
      }
    }
  `,
})
export class NewsHeadlines {
  readonly feed = input<NewsFeed | null>(null);
  readonly loading = input(false);
  readonly variant = input<'compact' | 'featured'>('compact');

  protected readonly skeletons = [1, 2, 3, 4];
  private readonly failed = signal<ReadonlySet<string>>(new Set());

  protected readonly items = computed<NewsHeadline[]>(() => this.feed()?.headlines ?? []);
  protected readonly hero = computed(() =>
    this.variant() === 'featured' ? this.items()[0] : undefined,
  );
  protected readonly rest = computed(() =>
    this.variant() === 'featured' ? this.items().slice(1) : this.items(),
  );

  protected imageOf(h: NewsHeadline): string | null {
    return h.imageUrl && /^https?:\/\//i.test(h.imageUrl) && !this.failed().has(h.id)
      ? h.imageUrl
      : null;
  }
  protected onImgError(h: NewsHeadline): void {
    this.failed.update((set) => new Set(set).add(h.id));
  }
  protected link(h: NewsHeadline): string | null {
    return /^https?:\/\//i.test(h.url) ? h.url : null;
  }
  protected initial(h: NewsHeadline): string {
    return (h.publisher || h.title || '?').trim().charAt(0).toUpperCase();
  }
  private toMs(epoch: number): number {
    return epoch < 1e12 ? epoch * 1000 : epoch;
  }
  protected ago(epoch: number): string {
    const diff = Date.now() - this.toMs(epoch);
    const min = Math.floor(diff / 60_000);
    if (min < 1) return 'Just now';
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d ago`;
    return new Date(this.toMs(epoch)).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  protected fullDate(epoch: number): string {
    return new Date(this.toMs(epoch)).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
}
