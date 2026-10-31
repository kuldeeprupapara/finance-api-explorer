import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },

      {
        path: 'dashboard',
        title: 'Dashboard',
        loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage),
      },
      {
        path: 'markets',
        title: 'Global Markets',
        loadComponent: () => import('./features/markets/global-markets-page').then((m) => m.GlobalMarketsPage),
      },
      {
        path: 'markets/clock',
        title: 'Market Clock',
        loadComponent: () => import('./features/markets/market-clock-page').then((m) => m.MarketClockPage),
      },
      {
        path: 'discover',
        title: 'Discover',
        loadComponent: () => import('./features/discover/discover-page').then((m) => m.DiscoverPage),
      },
      {
        path: 'asset/:symbol',
        title: 'Research',
        loadComponent: () => import('./features/asset/asset-workspace-page').then((m) => m.AssetWorkspacePage),
      },

      {
        path: 'market/chart',
        title: 'Chart / Historical Data',
        loadComponent: () => import('./features/market/chart/chart-page').then((m) => m.ChartPage),
      },
      {
        path: 'market/quote',
        title: 'Quote / Live Price',
        loadComponent: () => import('./features/market/quote/quote-page').then((m) => m.QuotePage),
      },
      {
        path: 'market/quotes',
        title: 'Multiple Quotes',
        loadComponent: () => import('./features/market/quotes/quotes-page').then((m) => m.QuotesPage),
      },
      {
        path: 'market/search',
        title: 'Search',
        loadComponent: () => import('./features/market/search/search-page').then((m) => m.SearchPage),
      },
      {
        path: 'market/summary',
        title: 'Market Summary',
        loadComponent: () => import('./features/market/summary/summary-page').then((m) => m.SummaryPage),
      },
      {
        path: 'market/time',
        title: 'Market Time',
        loadComponent: () => import('./features/market/time/time-page').then((m) => m.TimePage),
      },
      {
        path: 'market/trending',
        title: 'Trending Tickers',
        loadComponent: () => import('./features/market/trending/trending-page').then((m) => m.TrendingPage),
      },
      {
        path: 'market/streaming',
        title: 'Live Quote Streaming',
        loadComponent: () => import('./features/market/streaming/streaming-page').then((m) => m.StreamingPage),
      },

      {
        path: 'company/summary/:symbol',
        title: 'Quote Summary',
        loadComponent: () => import('./features/company/summary/company-summary-page').then((m) => m.CompanySummaryPage),
      },
      {
        path: 'company/financials/:symbol',
        title: 'Financials',
        loadComponent: () =>
          import('./features/company/financials/company-financials-page').then((m) => m.CompanyFinancialsPage),
      },
      {
        path: 'company/options/:symbol',
        title: 'Options Chain',
        loadComponent: () => import('./features/company/options/company-options-page').then((m) => m.CompanyOptionsPage),
      },
      {
        path: 'company/profile/:symbol',
        title: 'Company Profile',
        loadComponent: () => import('./features/company/profile/company-profile-page').then((m) => m.CompanyProfilePage),
      },
      {
        path: 'company/holders/:symbol',
        title: 'Holders',
        loadComponent: () => import('./features/company/holders/company-holders-page').then((m) => m.CompanyHoldersPage),
      },
      {
        path: 'company/sustainability/:symbol',
        title: 'Sustainability',
        loadComponent: () =>
          import('./features/company/sustainability/company-sustainability-page').then(
            (m) => m.CompanySustainabilityPage,
          ),
      },

      {
        path: 'screener',
        title: 'Screener',
        loadComponent: () => import('./features/screener/screener-page').then((m) => m.ScreenerPage),
      },

      {
        path: 'playground',
        title: 'API Playground',
        loadComponent: () => import('./features/playground/playground-page').then((m) => m.PlaygroundPage),
      },

      {
        path: 'system/api-health',
        title: 'API Health',
        loadComponent: () => import('./features/system/api-health-page').then((m) => m.ApiHealthPage),
      },
      {
        path: 'about',
        title: 'About',
        loadComponent: () => import('./features/system/about-page').then((m) => m.AboutPage),
      },

      { path: '**', redirectTo: 'dashboard' },
    ],
  },
];
