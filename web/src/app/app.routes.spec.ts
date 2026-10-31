import { Route } from '@angular/router';
import { describe, it, expect } from 'vitest';
import { routes } from './app.routes';

/**
 * Cheap "no dead links" regression guard: every route's loadComponent() must resolve to
 * an actual component class. A typo'd import path fails here instead of as a runtime 404
 * only discovered by clicking through the app.
 */
describe('app.routes', () => {
  const shellRoute = routes[0];
  const children: Route[] = shellRoute.children ?? [];

  it('declares at least one child route per sidebar screen', () => {
    expect(children.length).toBeGreaterThan(15);
  });

  const loadable = children.filter((r) => typeof r.loadComponent === 'function');

  it.each(loadable.map((r) => [r.path, r] as const))(
    'route "%s" resolves its lazy component',
    async (_path, route) => {
      const loaded = await route.loadComponent!();
      const componentClass = typeof loaded === 'function' ? loaded : (loaded as { default: unknown }).default;
      expect(componentClass).toBeTruthy();
      expect(typeof componentClass).toBe('function');
    },
    20000, // first dynamic import of a chart screen cold-transforms the echarts dependency graph
  );

  it('has no duplicate paths', () => {
    const paths = children.map((r) => r.path).filter((p): p is string => typeof p === 'string' && p !== '**');
    expect(new Set(paths).size).toBe(paths.length);
  });
});
