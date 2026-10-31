import { Injectable, signal } from '@angular/core';

/** Shared between the header (hamburger/collapse buttons) and the sidebar itself. */
@Injectable({ providedIn: 'root' })
export class SidebarState {
  /** Desktop: icon-only rail vs full width. */
  readonly collapsed = signal(false);
  /** Mobile: off-canvas drawer open/closed. */
  readonly mobileOpen = signal(false);

  toggleCollapsed(): void {
    this.collapsed.update((v) => !v);
  }

  toggleMobile(): void {
    this.mobileOpen.update((v) => !v);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }
}
