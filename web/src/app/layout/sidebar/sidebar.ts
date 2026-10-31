import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideClock,
  LucideLayoutDashboard,
  LucidePanelLeftClose,
  LucidePanelLeftOpen,
  LucideGlobe2,
  LucideBookOpen,
  LucideSettings,
  LucideSearch,
  LucideTrendingUp,
  LucideX,
} from '@lucide/angular';
import { CurrentSymbol } from '../../core/services/current-symbol';
import { buildNavGroups } from './nav-model';
import { SidebarState } from './sidebar-state';

@Component({
  selector: 'app-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    RouterLinkActive,
    LucideClock,
    LucideLayoutDashboard,
    LucidePanelLeftClose,
    LucidePanelLeftOpen,
    LucideGlobe2,
    LucideBookOpen,
    LucideSettings,
    LucideSearch,
    LucideTrendingUp,
    LucideX,
  ],
  templateUrl: './sidebar.html',
})
export class Sidebar {
  protected readonly state = inject(SidebarState);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly filterTerm = signal('');

  protected readonly groups = computed(() => buildNavGroups(this.currentSymbol.symbol()));

  protected readonly filteredGroups = computed(() => {
    const term = this.filterTerm().trim().toLowerCase();
    if (!term) {
      return this.groups();
    }
    return this.groups()
      .map((group) => ({ ...group, items: group.items.filter((i) => i.label.toLowerCase().includes(term)) }))
      .filter((group) => group.items.length > 0);
  });

}
