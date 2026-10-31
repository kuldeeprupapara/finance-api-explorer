import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, retry, Subscription, timer } from 'rxjs';
import { ChartApi } from '../../core/api/chart-api';
import { MarketApi } from '../../core/api/market-api';
import { NewsApi } from '../../core/api/news-api';
import { QuoteApi } from '../../core/api/quote-api';
import { StreamingApi } from '../../core/api/streaming-api';
import { HistoricalCandle, MarketSession, StockQuote } from '../../core/models/market.models';
import { CurrentSymbol } from '../../core/services/current-symbol';
import { LoadingSkeleton } from '../../shared/components/loading-skeleton/loading-skeleton';
import { NewsHeadlines } from '../../shared/components/news-headlines/news-headlines';
import { formatNumber, formatPercent } from '../../shared/utils/format';
import * as echarts from 'echarts';

interface DashboardRegion {
  code: 'US' | 'IN' | 'GB' | 'CA' | 'AU' | 'DE' | 'FR' | 'JP' | 'HK' | 'SG';
  label: string;
  adjective: string;
  flag: string;
  currency: string;
  exchange: string;
  benchmark: string;
  watchlist: string[];
}
interface ChartRange {
  key: string;
  range: string;
  interval: string;
}
interface SectorDef {
  name: string;
  symbol: string;
  weight: number;
}
interface SectorPerf extends SectorDef {
  pct: number | null;
}
interface SectorRange {
  key: string;
  range: string;
  mode: 'day' | 'span';
}
interface EventRow {
  date: string;
  event: string;
  company: string;
  estimate: string;
}
type MoversTab = 'gainers' | 'losers' | 'active';

const DASHBOARD_REGIONS: DashboardRegion[] = [
  {
    code: 'IN',
    label: 'India',
    adjective: 'Indian',
    flag: '🇮🇳',
    currency: '₹',
    exchange: 'NSE',
    benchmark: '^NSEI',
    watchlist: ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS'],
  },
  {
    code: 'US',
    label: 'United States',
    adjective: 'US',
    flag: '🇺🇸',
    currency: '$',
    exchange: 'NYSE',
    benchmark: '^GSPC',
    watchlist: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL'],
  },
  {
    code: 'GB',
    label: 'United Kingdom',
    adjective: 'UK',
    flag: '🇬🇧',
    currency: '£',
    exchange: 'LSE',
    benchmark: '^FTSE',
    watchlist: ['SHEL.L', 'AZN.L', 'HSBA.L', 'ULVR.L', 'BP.L'],
  },
  {
    code: 'CA',
    label: 'Canada',
    adjective: 'Canadian',
    flag: '🇨🇦',
    currency: '$',
    exchange: 'TSX',
    benchmark: '^GSPTSE',
    watchlist: ['SHOP.TO', 'RY.TO', 'TD.TO', 'ENB.TO', 'CNR.TO'],
  },
  {
    code: 'AU',
    label: 'Australia',
    adjective: 'Australian',
    flag: '🇦🇺',
    currency: '$',
    exchange: 'ASX',
    benchmark: '^AXJO',
    watchlist: ['BHP.AX', 'CBA.AX', 'CSL.AX', 'NAB.AX', 'WBC.AX'],
  },
  {
    code: 'DE',
    label: 'Germany',
    adjective: 'German',
    flag: '🇩🇪',
    currency: '€',
    exchange: 'XETRA',
    benchmark: '^GDAXI',
    watchlist: ['SAP.DE', 'SIE.DE', 'ALV.DE', 'DTE.DE', 'MBG.DE'],
  },
  {
    code: 'FR',
    label: 'France',
    adjective: 'French',
    flag: '🇫🇷',
    currency: '€',
    exchange: 'EURONEXT',
    benchmark: '^FCHI',
    watchlist: ['MC.PA', 'OR.PA', 'TTE.PA', 'SAN.PA', 'AIR.PA'],
  },
  {
    code: 'JP',
    label: 'Japan',
    adjective: 'Japanese',
    flag: '🇯🇵',
    currency: '¥',
    exchange: 'TSE',
    benchmark: '^N225',
    watchlist: ['7203.T', '6758.T', '8306.T', '9984.T', '6861.T'],
  },
  {
    code: 'HK',
    label: 'Hong Kong',
    adjective: 'Hong Kong',
    flag: '🇭🇰',
    currency: 'HK$',
    exchange: 'HKEX',
    benchmark: '^HSI',
    watchlist: ['0700.HK', '9988.HK', '0005.HK', '1299.HK', '3690.HK'],
  },
  {
    code: 'SG',
    label: 'Singapore',
    adjective: 'Singapore',
    flag: '🇸🇬',
    currency: 'S$',
    exchange: 'SGX',
    benchmark: '^STI',
    watchlist: ['D05.SI', 'O39.SI', 'U11.SI', 'C6L.SI', 'Z74.SI'],
  },
];

const CHART_RANGES: ChartRange[] = [
  { key: '1D', range: '1d', interval: '5m' },
  { key: '1W', range: '5d', interval: '30m' },
  { key: '1M', range: '1mo', interval: '1d' },
  { key: '3M', range: '3mo', interval: '1d' },
  { key: '1Y', range: '1y', interval: '1d' },
  { key: '5Y', range: '5y', interval: '1wk' },
  { key: 'All', range: 'max', interval: '1mo' },
];
const SECTOR_RANGES: SectorRange[] = [
  { key: '1D', range: '5d', mode: 'day' },
  { key: '1W', range: '5d', mode: 'span' },
  { key: '1M', range: '1mo', mode: 'span' },
  { key: '1Y', range: '1y', mode: 'span' },
];
// Sector index / ETF symbols are Yahoo-style. Any symbol your backend cannot serve is skipped.
const SECTORS: Record<string, SectorDef[]> = {
  IN: [
    { name: 'Financials', symbol: '^CNXFIN', weight: 36 },
    { name: 'IT', symbol: '^CNXIT', weight: 12 },
    { name: 'Oil & Gas', symbol: '^CNXENERGY', weight: 11 },
    { name: 'FMCG', symbol: '^CNXFMCG', weight: 9 },
    { name: 'Automobile', symbol: '^CNXAUTO', weight: 7 },
    { name: 'Metals', symbol: '^CNXMETAL', weight: 5 },
    { name: 'Pharma', symbol: '^CNXPHARMA', weight: 5 },
    { name: 'Consumer', symbol: '^CNXCONSUM', weight: 4 },
    { name: 'Infra', symbol: '^CNXINFRA', weight: 3 },
    { name: 'Realty', symbol: '^CNXREALTY', weight: 2 },
    { name: 'Media', symbol: '^CNXMEDIA', weight: 1.5 },
  ],
  US: [
    { name: 'Technology', symbol: 'XLK', weight: 30 },
    { name: 'Financials', symbol: 'XLF', weight: 13 },
    { name: 'Health Care', symbol: 'XLV', weight: 11 },
    { name: 'Consumer Disc.', symbol: 'XLY', weight: 11 },
    { name: 'Industrials', symbol: 'XLI', weight: 9 },
    { name: 'Communication', symbol: 'XLC', weight: 9 },
    { name: 'Consumer Staples', symbol: 'XLP', weight: 6 },
    { name: 'Energy', symbol: 'XLE', weight: 4 },
    { name: 'Utilities', symbol: 'XLU', weight: 3 },
    { name: 'Materials', symbol: 'XLB', weight: 2 },
    { name: 'Real Estate', symbol: 'XLRE', weight: 2 },
  ],
};
const QUICK_ACTIONS = [
  {
    icon: 'search',
    title: 'Stock Screener',
    text: 'Find opportunities with smart filters',
    route: '/discover',
  },
  {
    icon: 'bars',
    title: 'Explore Sectors',
    text: 'Deep dive into sector performance',
    route: '/markets',
  },
  {
    icon: 'scale',
    title: 'Compare Stocks',
    text: 'Compare key financial metrics',
    route: '/research',
  },
  {
    icon: 'bell',
    title: 'Create Alert',
    text: 'Get notified on price or news',
    route: '/settings',
  },
];
const UP = '#22c55e';
const DOWN = '#ef4444';

function pctFrom(candles: HistoricalCandle[], mode: 'day' | 'span'): number | null {
  const closes = candles.map((c) => c.close).filter((v): v is number => v !== null);
  if (closes.length < 2) return null;
  const last = closes[closes.length - 1];
  const base = mode === 'day' ? closes[closes.length - 2] : closes[0];
  return base ? (last / base - 1) * 100 : null;
}

@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.css',
  host: { '(document:click)': 'regionMenuOpen.set(false)' },
})
export class DashboardPage {
  private readonly quoteApi = inject(QuoteApi);
  private readonly marketApi = inject(MarketApi);
  private readonly newsApi = inject(NewsApi);
  private readonly chartApi = inject(ChartApi);
  private readonly streamingApi = inject(StreamingApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private streamSubscription: Subscription | null = null;

  protected readonly currentSymbol = inject(CurrentSymbol);
  protected readonly mainChartHost = viewChild<ElementRef<HTMLDivElement>>('mainChartHost');
  protected readonly sectorHost = viewChild<ElementRef<HTMLDivElement>>('sectorHost');
  private mainChart: echarts.ECharts | null = null;
  private mainHost: HTMLElement | null = null;
  private sectorChart: echarts.ECharts | null = null;
  private sectorHostEl: HTMLElement | null = null;

  // TODO: replace with your auth/profile service
  protected readonly userName = 'Kuldeep';

  protected readonly regions = DASHBOARD_REGIONS;
  protected readonly chartRanges = CHART_RANGES;
  protected readonly sectorRanges = SECTOR_RANGES;
  protected readonly quickActions = QUICK_ACTIONS;
  protected readonly eventTabs = ['Earnings', 'Economic Calendar', 'IPO', 'Dividends'];
  protected readonly eventTab = signal('Earnings');
  protected readonly eventRows = signal<EventRow[]>([]);
  protected readonly moversTab = signal<MoversTab>('gainers');
  protected readonly selectedRegion = signal(DASHBOARD_REGIONS[0]);
  protected readonly regionMenuOpen = signal(false);
  protected readonly watchlist = signal(DASHBOARD_REGIONS[0].watchlist);
  protected readonly chartRange = signal(CHART_RANGES[0]);
  protected readonly sectorRange = signal(SECTOR_RANGES[0]);
  protected readonly now = signal(Date.now());

  protected readonly watchlistSnapshot = rxResource({
    params: () => this.watchlist(),
    stream: ({ params }) => (params.length ? this.quoteApi.getQuotes(params) : of([])),
  });
  private readonly streamedQuotes = signal<Record<string, StockQuote>>({});
  protected readonly watchlistQuotes = computed(() => {
    const initial = this.watchlistSnapshot.value() ?? [];
    const snapshots = new Map(initial.map((quote) => [quote.symbol, quote]));
    const live = this.streamedQuotes();
    return this.watchlist()
      .map((symbol) => live[symbol] ?? snapshots.get(symbol))
      .filter((quote): quote is StockQuote => Boolean(quote));
  });
  protected readonly streamState = signal<
    'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error'
  >('idle');
  protected readonly lastUpdated = signal<Date | null>(null);

  protected readonly marketSummary = rxResource({
    params: () => this.selectedRegion().code,
    stream: ({ params }) => this.marketApi.getSummary(params),
  });
  protected readonly marketNews = rxResource({
    params: () => this.selectedRegion().code,
    stream: ({ params }) => this.newsApi.forRegion(params, 4),
  });
  protected readonly sessions = rxResource({ stream: () => this.marketApi.getSessions() });
  protected readonly previewChart = rxResource({
    params: () => ({ symbol: this.selectedRegion().benchmark, range: this.chartRange() }),
    stream: ({ params }) =>
      this.chartApi.getChart(params.symbol, {
        range: params.range.range,
        interval: params.range.interval,
      }),
  });
  protected readonly sectorData = rxResource({
    params: () => ({ code: this.selectedRegion().code, range: this.sectorRange() }),
    stream: ({ params }) => {
      const defs = SECTORS[params.code] ?? [];
      if (!defs.length) return of<SectorPerf[]>([]);
      return forkJoin(
        defs.map((d) =>
          this.chartApi.getChart(d.symbol, { range: params.range.range, interval: '1d' }).pipe(
            map((res): SectorPerf => ({ ...d, pct: pctFrom(res.candles, params.range.mode) })),
            catchError(() => of<SectorPerf>({ ...d, pct: null })),
          ),
        ),
      );
    },
  });

  protected readonly sectorTiles = computed(() =>
    (this.sectorData.value() ?? []).filter((s) => s.pct !== null),
  );
  protected readonly benchmarkIndex = computed(() => {
    const list = this.marketSummary.value()?.indices ?? [];
    return list.find((i) => i.symbol === this.selectedRegion().benchmark) ?? list[0] ?? null;
  });
  protected readonly headerPrice = computed(() => {
    const idx = this.benchmarkIndex();
    if (idx?.regularMarketPrice != null)
      return { price: idx.regularMarketPrice, change: idx.change, pct: idx.changePercent };
    const c = (this.previewChart.value()?.candles ?? []).filter((x) => x.close !== null);
    if (c.length < 2) return null;
    const price = c[c.length - 1].close!;
    const prev = c[c.length - 2].close!;
    return { price, change: price - prev, pct: ((price - prev) / prev) * 100 };
  });
  protected readonly movers = computed(() => {
    const list = [...this.watchlistQuotes()];
    const tab = this.moversTab();
    if (tab === 'gainers')
      list.sort((a, b) => (b.changePercent ?? -Infinity) - (a.changePercent ?? -Infinity));
    else if (tab === 'losers')
      list.sort((a, b) => (a.changePercent ?? Infinity) - (b.changePercent ?? Infinity));
    else list.sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0));
    return list.slice(0, 5);
  });
  protected readonly marketStatus = computed(() => {
    const ex = this.selectedRegion().exchange;
    const s = (this.sessions.value() ?? []).find((x) =>
      `${x.exchangeId} ${x.exchangeName}`.toUpperCase().includes(ex),
    );
    if (!s) return null;
    const active = this.isActive(s);
    const target = active ? s.nextCloseEpoch : s.nextOpenEpoch;
    let note = '';
    if (target) {
      const m = Math.max(0, Math.round((target * 1000 - this.now()) / 60_000));
      note = `${active ? 'Closes' : 'Opens'} in ${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
    }
    return { active, label: `Market ${active ? 'Open' : 'Closed'}`, note };
  });
  protected readonly greeting = computed(() => {
    const h = new Date(this.now()).getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  });

  readonly formatNumber = formatNumber;
  readonly formatPercent = formatPercent;
  private readonly compact = new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  constructor() {
    const clockTimer = setInterval(() => this.now.set(Date.now()), 1_000);
    const resize = () => {
      this.mainChart?.resize();
      this.sectorChart?.resize();
    };
    window.addEventListener('resize', resize);
    this.destroyRef.onDestroy(() => {
      clearInterval(clockTimer);
      window.removeEventListener('resize', resize);
      this.mainChart?.dispose();
      this.sectorChart?.dispose();
      this.streamSubscription?.unsubscribe();
    });
    effect(() => this.renderMainChart());
    effect(() => this.renderSectors());
    this.restartStream();
  }

  addToWatchlist(symbol: string): void {
    const normalized = symbol.trim().toUpperCase();
    if (normalized && !this.watchlist().includes(normalized)) {
      this.watchlist.update((list) => [...list, normalized]);
      this.restartStream();
    }
  }
  selectRegion(region: DashboardRegion): void {
    this.selectedRegion.set(region);
    this.regionMenuOpen.set(false);
    this.watchlist.set(region.watchlist);
    this.streamedQuotes.set({});
    this.lastUpdated.set(null);
    this.restartStream();
  }
  toggleRegionMenu(event: Event): void {
    event.stopPropagation();
    this.regionMenuOpen.update((open) => !open);
  }
  removeFromWatchlist(symbol: string, event?: Event): void {
    event?.stopPropagation();
    this.watchlist.update((list) => list.filter((s) => s !== symbol));
    this.streamedQuotes.update((quotes) => {
      const remaining = { ...quotes };
      delete remaining[symbol];
      return remaining;
    });
    this.restartStream();
  }
  openSymbol(symbol: string): void {
    this.currentSymbol.set(symbol);
    this.router.navigate(['/asset', symbol]);
  }
  setRange(r: ChartRange): void {
    this.chartRange.set(r);
  }
  setSectorRange(r: SectorRange): void {
    this.sectorRange.set(r);
  }

  isActive(s: MarketSession): boolean {
    return s.continuous || ['OPEN', 'PRE_MARKET', 'AFTER_HOURS'].includes(s.state);
  }
  tone(v: number | null | undefined): string {
    return v == null ? '' : v >= 0 ? 'up' : 'down';
  }
  signedNumber(value: number | null): string {
    return value === null ? '—' : `${value >= 0 ? '+' : ''}${formatNumber(value)}`;
  }
  signedPercent(value: number | null): string {
    return value === null ? '—' : `${value >= 0 ? '+' : ''}${formatPercent(value)}`;
  }
  compactVolume(v: number | null): string {
    return v === null ? '—' : this.compact.format(v);
  }
  shortSymbol(symbol: string): string {
    return symbol.replace(/\.(NS|BO|L|TO|AX|DE|PA|T|HK|SI)$/, '');
  }
  dateText(): string {
    const d = new Date(this.now());
    const wd = d.toLocaleDateString('en-GB', { weekday: 'short' });
    const day = d.toLocaleDateString('en-GB', { day: '2-digit' });
    const mon = d.toLocaleDateString('en-GB', { month: 'short' });
    return `${wd}, ${day} ${mon} ${d.getFullYear()}`;
  }
  timeText(): string {
    const d = new Date(this.now());
    const tz =
      Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Kolkata' ? 'IST' : 'local time';
    return `${d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })} ${tz}`;
  }
  sparkSeeded(symbol: string | null, pct: number | null): string {
    let seed =
      [...(symbol ?? 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const drift = (pct ?? 0) >= 0 ? -0.55 : 0.55;
    let y = (pct ?? 0) >= 0 ? 22 : 8;
    const pts: string[] = [];
    for (let x = 0; x <= 100; x += 4) {
      y = Math.min(26, Math.max(3, y + drift + (rnd() - 0.5) * 6));
      pts.push(`${x},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }

  private renderMainChart(): void {
    const host = this.mainChartHost()?.nativeElement;
    const data = this.previewChart.value();
    if (!host) return;
    let chart = this.mainChart;
    if (!chart || host !== this.mainHost) {
      chart?.dispose();
      chart = echarts.init(host);
      this.mainChart = chart;
      this.mainHost = host;
    }
    const candles = (data?.candles ?? []).filter((c) => c.close !== null);
    const key = this.chartRange().key;
    const intraday = key === '1D' || key === '1W';
    const longRange = key === '5Y' || key === 'All';
    const opts: Intl.DateTimeFormatOptions = intraday
      ? {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          ...(key === '1W' ? { day: '2-digit', month: 'short' } : {}),
        }
      : { day: '2-digit', month: 'short', ...(longRange ? { year: 'numeric' } : {}) };
    let formatter: Intl.DateTimeFormat;
    try {
      formatter = new Intl.DateTimeFormat('en-GB', {
        ...opts,
        timeZone: data?.timezone ?? undefined,
      });
    } catch {
      formatter = new Intl.DateTimeFormat('en-GB', opts);
    }
    const labels = candles.map((c) =>
      formatter.format(c.timestamp < 1e12 ? c.timestamp * 1000 : c.timestamp),
    );
    const values = candles.map((c) => c.close as number);
    const up = values.length < 2 || values[values.length - 1] >= values[0];
    const color = up ? UP : DOWN;
    chart.setOption(
      {
        backgroundColor: 'transparent',
        grid: { left: 8, right: 58, top: 12, bottom: 26 },
        tooltip: {
          trigger: 'axis',
          backgroundColor: '#071d30',
          borderColor: '#28516f',
          textStyle: { color: '#e2e8f0', fontSize: 12 },
        },
        xAxis: {
          type: 'category',
          data: labels,
          boundaryGap: false,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: '#8da2b5', fontSize: 11, hideOverlap: true },
        },
        yAxis: {
          type: 'value',
          position: 'right',
          scale: true,
          splitLine: { lineStyle: { color: '#16344a', type: 'dashed' } },
          axisLabel: { color: '#cbd5e1', fontSize: 11 },
        },
        series: [
          {
            type: 'line',
            data: values,
            symbol: 'none',
            smooth: false,
            lineStyle: { color, width: 2 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: color + '66' },
                { offset: 1, color: color + '03' },
              ]),
            },
          },
        ],
      },
      { notMerge: true },
    );
  }

  private renderSectors(): void {
    const host = this.sectorHost()?.nativeElement;
    const tiles = this.sectorTiles();
    if (!host) return;
    let chart = this.sectorChart;
    if (!chart || host !== this.sectorHostEl) {
      chart?.dispose();
      chart = echarts.init(host);
      this.sectorChart = chart;
      this.sectorHostEl = host;
    }
    const colorFor = (p: number) => {
      const k = Math.min(Math.abs(p), 2) / 2;
      return p >= 0 ? `hsl(150, 62%, ${22 + k * 10}%)` : `hsl(355, 58%, ${28 + k * 8}%)`;
    };
    chart.setOption(
      {
        backgroundColor: 'transparent',
        tooltip: {
          backgroundColor: '#071d30',
          borderColor: '#28516f',
          textStyle: { color: '#e2e8f0', fontSize: 12 },
          formatter: (p: { name: string; data: { pct: number } }) =>
            `<b>${p.name}</b><br/>${p.data.pct >= 0 ? '+' : ''}${p.data.pct.toFixed(2)}%`,
        },
        series: [
          {
            type: 'treemap',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            roam: false,
            nodeClick: false,
            breadcrumb: { show: false },
            squareRatio: 1.3,
            itemStyle: { borderColor: '#04131f', borderWidth: 2, gapWidth: 2, borderRadius: 3 },
            label: {
              show: true,
              position: 'insideTopLeft',
              padding: [8, 10],
              formatter: (p: { name: string; data: { pct: number } }) =>
                `{n|${p.name}}\n{v|${p.data.pct >= 0 ? '+' : ''}${p.data.pct.toFixed(2)}%}`,
              rich: {
                n: { color: '#fff', fontSize: 12, fontWeight: 700, lineHeight: 16 },
                v: { color: '#e7f7ee', fontSize: 11, lineHeight: 16 },
              },
            },
            data: tiles.map((t) => ({
              name: t.name,
              value: t.weight,
              pct: t.pct as number,
              itemStyle: { color: colorFor(t.pct as number) },
            })),
          },
        ],
      },
      { notMerge: true },
    );
  }

  private restartStream(): void {
    this.streamSubscription?.unsubscribe();
    const symbols = this.watchlist();
    if (!symbols.length) {
      this.streamState.set('idle');
      return;
    }
    this.streamState.set('connecting');
    this.streamSubscription = this.streamingApi
      .streamQuotes(symbols)
      .pipe(
        retry({
          delay: (_error, retryCount) => {
            this.streamState.set('reconnecting');
            return timer(Math.min(1_000 * 2 ** Math.min(retryCount - 1, 4), 15_000));
          },
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (quote) => {
          this.streamedQuotes.update((quotes) => ({ ...quotes, [quote.symbol]: quote }));
          this.lastUpdated.set(new Date());
          this.streamState.set('connected');
        },
        error: () => this.streamState.set('error'),
      });
  }
}
