import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LucideChevronDown,
  LucideMenu,
  LucideMoon,
  LucideSettings,
  LucideSun,
  LucideTrendingUp,
} from '@lucide/angular';
import { catchError, of } from 'rxjs';
import { MarketApi } from '../../core/api/market-api';
import { SearchResultItem } from '../../core/models/market.models';
import { CurrencyPreference, SUPPORTED_CURRENCIES } from '../../core/services/currency-preference';
import { CurrentSymbol } from '../../core/services/current-symbol';
import { ThemeService } from '../../core/services/theme';
import { SymbolSearch } from '../../shared/components/symbol-search/symbol-search';
import { SidebarState } from '../sidebar/sidebar-state';

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    SymbolSearch,
    LucideChevronDown,
    LucideMenu,
    LucideMoon,
    LucideSettings,
    LucideSun,
    LucideTrendingUp,
  ],
  templateUrl: './header.html',
})
export class Header {
  protected readonly sidebarState = inject(SidebarState);
  protected readonly theme = inject(ThemeService);
  protected readonly currencyPreference = inject(CurrencyPreference);
  protected readonly currencies = SUPPORTED_CURRENCIES;
  private readonly currentSymbol = inject(CurrentSymbol);
  private readonly marketApi = inject(MarketApi);
  private readonly router = inject(Router);

  protected readonly settingsOpen = signal(false);
  protected readonly currencyMenuOpen = signal(false);

  protected readonly marketTime = toSignal(
    this.marketApi.getTime().pipe(catchError(() => of(null))),
    { initialValue: null },
  );

  onSymbolSelected(item: SearchResultItem): void {
    this.currentSymbol.set(item.symbol);
    this.router.navigate(['/asset', item.symbol]);
  }

  setCurrency(code: (typeof SUPPORTED_CURRENCIES)[number]): void {
    this.currencyPreference.set(code);
    this.currencyMenuOpen.set(false);
  }
}
