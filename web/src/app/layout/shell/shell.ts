import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';

export interface Breadcrumb {
  label: string;
  url: string;
}

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, Header, Sidebar],
  templateUrl: './shell.html',
})
export class Shell {
  private readonly router = inject(Router);

  protected readonly breadcrumbs = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => this.buildBreadcrumbs()),
    ),
    { initialValue: [] as Breadcrumb[] },
  );

  protected readonly pageTitle = computed(() => this.breadcrumbs().at(-1)?.label ?? '');

  private buildBreadcrumbs(): Breadcrumb[] {
    const crumbs: Breadcrumb[] = [];
    let node: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    let url = '';
    while (node) {
      const segment = node.url.map((s) => s.path).join('/');
      if (segment) {
        url += `/${segment}`;
      }
      const title = node.routeConfig?.title;
      if (typeof title === 'string') {
        crumbs.push({ label: title, url });
      }
      node = node.firstChild;
    }
    return crumbs;
  }
}
