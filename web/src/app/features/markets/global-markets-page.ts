import {
  afterNextRender,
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
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, retry, Subscription, timer } from 'rxjs';
import { ChartApi } from '../../core/api/chart-api';
import { MarketApi } from '../../core/api/market-api';
import { NewsApi } from '../../core/api/news-api';
import {
  HistoricalCandle,
  MarketIndex,
  MarketSession,
  MarketSummary,
} from '../../core/models/market.models';
import { StreamingApi } from '../../core/api/streaming-api';
import { ErrorState } from '../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../shared/components/loading-skeleton/loading-skeleton';
import { formatNumber, formatPercent } from '../../shared/utils/format';
import { toDisplayError } from '../../core/api/api-exception';
import { NewsHeadlines } from '../../shared/components/news-headlines/news-headlines';
import * as echarts from 'echarts';

const REGIONS = ['US', 'GB', 'IN', 'CA', 'AU', 'DE', 'FR', 'JP', 'HK', 'SG'];

interface MarketRegion {
  code: string;
  label: string;
  flag: string;
  benchmark: string;
  exchange: string;
}
interface MarketGroup {
  label: string;
  regions: string[];
}
interface GlobalIndex extends MarketIndex {
  region: string;
  flag: string;
}
interface ChartRange {
  key: string;
  range: string;
  interval: string;
}
interface Instrument {
  symbol: string;
  label: string;
  icon: string;
}
interface InstrumentQuote extends Instrument {
  price: number | null;
  change: number | null;
  pct: number | null;
  closes: number[];
  currency: string;
}
interface HeatRegion {
  label: string;
  flag: string;
  symbols: string[];
  countries: string[];
}
interface HeatPerf {
  region: string;
  flag: string;
  change: number | null;
  ytd: number | null;
  countries: string[];
}
interface SymbolPerf {
  day: number;
  ytd: number;
}

const MARKET_REGIONS: MarketRegion[] = [
  { code: 'IN', label: 'India', flag: '🇮🇳', benchmark: '^NSEI', exchange: 'NSE' },
  { code: 'US', label: 'United States', flag: '🇺🇸', benchmark: '^GSPC', exchange: 'NYSE' },
  { code: 'GB', label: 'United Kingdom', flag: '🇬🇧', benchmark: '^FTSE', exchange: 'LSE' },
  { code: 'DE', label: 'Germany', flag: '🇩🇪', benchmark: '^GDAXI', exchange: 'XETRA' },
  { code: 'FR', label: 'France', flag: '🇫🇷', benchmark: '^FCHI', exchange: 'EURONEXT' },
  { code: 'JP', label: 'Japan', flag: '🇯🇵', benchmark: '^N225', exchange: 'TSE' },
  { code: 'HK', label: 'Hong Kong', flag: '🇭🇰', benchmark: '^HSI', exchange: 'HKEX' },
  { code: 'AU', label: 'Australia', flag: '🇦🇺', benchmark: '^AXJO', exchange: 'ASX' },
  { code: 'CA', label: 'Canada', flag: '🇨🇦', benchmark: '^GSPTSE', exchange: 'TSX' },
  { code: 'SG', label: 'Singapore', flag: '🇸🇬', benchmark: '^STI', exchange: 'SGX' },
];
const MARKET_GROUPS: MarketGroup[] = [
  { label: 'India', regions: ['IN'] },
  { label: 'United States', regions: ['US'] },
  { label: 'Europe', regions: ['GB', 'DE', 'FR'] },
  { label: 'Asia Pacific', regions: ['JP', 'HK', 'AU', 'SG'] },
  { label: 'Global', regions: REGIONS },
];
const CHART_RANGES: ChartRange[] = [
  { key: '1D', range: '1d', interval: '5m' },
  { key: '1W', range: '5d', interval: '30m' },
  { key: '1M', range: '1mo', interval: '1d' },
  { key: '3M', range: '3mo', interval: '1d' },
  { key: '1Y', range: '1y', interval: '1d' },
  { key: '5Y', range: '5y', interval: '1wk' },
  { key: 'Max', range: 'max', interval: '1mo' },
];
const INSTRUMENTS: Instrument[] = [
  { symbol: 'GC=F', label: 'Gold', icon: '🥇' },
  { symbol: 'BZ=F', label: 'Crude Oil (Brent)', icon: '🛢️' },
  { symbol: 'INR=X', label: 'USD/INR', icon: '💱' },
  { symbol: '^TNX', label: 'US 10Y Yield', icon: '🏛️' },
  { symbol: 'BTC-INR', label: 'Bitcoin', icon: '₿' },
  { symbol: 'SI=F', label: 'Silver', icon: '🥈' },
];

// Country names follow the Natural Earth naming used by the ECharts world.json map.
const HEAT_REGIONS: HeatRegion[] = [
  {
    label: 'United States',
    flag: '🇺🇸',
    symbols: ['^GSPC'],
    countries: ['United States', 'United States of America'],
  },
  { label: 'India', flag: '🇮🇳', symbols: ['^NSEI'], countries: ['India'] },
  {
    label: 'Europe',
    flag: '🇪🇺',
    symbols: ['^FTSE', '^GDAXI', '^FCHI'],
    countries: [
      'Albania',
      'Austria',
      'Belarus',
      'Belgium',
      'Bosnia and Herz.',
      'Bulgaria',
      'Croatia',
      'Czech Rep.',
      'Denmark',
      'Estonia',
      'Finland',
      'France',
      'Germany',
      'Greece',
      'Hungary',
      'Iceland',
      'Ireland',
      'Italy',
      'Kosovo',
      'Latvia',
      'Lithuania',
      'Luxembourg',
      'Macedonia',
      'Moldova',
      'Montenegro',
      'Netherlands',
      'Norway',
      'Poland',
      'Portugal',
      'Romania',
      'Serbia',
      'Slovakia',
      'Slovenia',
      'Spain',
      'Sweden',
      'Switzerland',
      'Ukraine',
      'United Kingdom',
    ],
  },
  {
    label: 'Asia Pacific',
    flag: '🌏',
    symbols: ['^N225', '^HSI', '^AXJO'],
    countries: [
      'China',
      'Japan',
      'South Korea',
      'Taiwan',
      'Mongolia',
      'Australia',
      'New Zealand',
      'Indonesia',
      'Malaysia',
      'Thailand',
      'Vietnam',
      'Philippines',
      'Singapore',
      'Myanmar',
      'Cambodia',
      'Laos',
      'Papua New Guinea',
      'Bangladesh',
      'Sri Lanka',
      'Nepal',
      'Pakistan',
    ],
  },
  {
    label: 'Latin America',
    flag: '🌎',
    symbols: ['^BVSP', '^MXX'],
    countries: [
      'Mexico',
      'Guatemala',
      'Belize',
      'Honduras',
      'El Salvador',
      'Nicaragua',
      'Costa Rica',
      'Panama',
      'Cuba',
      'Haiti',
      'Dominican Rep.',
      'Jamaica',
      'Colombia',
      'Venezuela',
      'Guyana',
      'Suriname',
      'Ecuador',
      'Peru',
      'Brazil',
      'Bolivia',
      'Paraguay',
      'Chile',
      'Argentina',
      'Uruguay',
    ],
  },
  {
    label: 'Middle East',
    flag: '🕌',
    symbols: ['^TASI.SR'],
    countries: [
      'Turkey',
      'Syria',
      'Iraq',
      'Iran',
      'Israel',
      'Jordan',
      'Lebanon',
      'Saudi Arabia',
      'Yemen',
      'Oman',
      'United Arab Emirates',
      'Qatar',
      'Kuwait',
      'Palestine',
    ],
  },
  {
    label: 'Africa',
    flag: '🌍',
    symbols: ['^J203.JO'],
    countries: [
      'Algeria',
      'Angola',
      'Benin',
      'Botswana',
      'Burkina Faso',
      'Burundi',
      'Cameroon',
      'Central African Rep.',
      'Chad',
      'Congo',
      'Dem. Rep. Congo',
      "Côte d'Ivoire",
      'Djibouti',
      'Egypt',
      'Eq. Guinea',
      'Eritrea',
      'Ethiopia',
      'Gabon',
      'Gambia',
      'Ghana',
      'Guinea',
      'Guinea-Bissau',
      'Kenya',
      'Lesotho',
      'Liberia',
      'Libya',
      'Madagascar',
      'Malawi',
      'Mali',
      'Mauritania',
      'Morocco',
      'Mozambique',
      'Namibia',
      'Niger',
      'Nigeria',
      'Rwanda',
      'Senegal',
      'Sierra Leone',
      'Somalia',
      'Somaliland',
      'S. Sudan',
      'South Africa',
      'Sudan',
      'Swaziland',
      'Tanzania',
      'Togo',
      'Tunisia',
      'Uganda',
      'W. Sahara',
      'Zambia',
      'Zimbabwe',
    ],
  },
];
const CURRENCY_SIGN: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥' };
const UP = '#22c55e';
const DOWN = '#ef4444';

function perfFromCandles(candles: HistoricalCandle[]): SymbolPerf | null {
  const closes = candles.map((c) => c.close).filter((v): v is number => v !== null);
  if (closes.length < 2) return null;
  const last = closes[closes.length - 1];
  const prev = closes[closes.length - 2];
  const first = closes[0];
  if (!prev || !first) return null;
  return { day: (last / prev - 1) * 100, ytd: (last / first - 1) * 100 };
}

@Component({
  selector: 'app-global-markets-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ErrorState, LoadingSkeleton, NewsHeadlines],
  templateUrl: './global-markets-page.html',
  styleUrl: './global-markets-page.css',
})
export class GlobalMarketsPage {
  private readonly marketApi = inject(MarketApi);
  private readonly newsApi = inject(NewsApi);
  private readonly chartApi = inject(ChartApi);
  private readonly streamingApi = inject(StreamingApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly worldMapHost = viewChild<ElementRef<HTMLDivElement>>('worldMapHost');
  protected readonly mainChartHost = viewChild<ElementRef<HTMLDivElement>>('mainChartHost');
  private readonly worldGeoJson = signal<object | null>(null);
  private worldMapChart: echarts.ECharts | null = null;
  private worldMapHostEl: HTMLElement | null = null;
  private mainChart: echarts.ECharts | null = null;
  private mainHost: HTMLElement | null = null;
  private mapRegistered = false;
  private liveSubscription: Subscription | null = null;
  private readonly streamedQuotes = signal<
    Record<
      string,
      { regularMarketPrice: number | null; change: number | null; changePercent: number | null }
    >
  >({});

  protected readonly streamState = signal<'connecting' | 'live' | 'reconnecting' | 'unavailable'>(
    'connecting',
  );
  protected readonly marketGroups = MARKET_GROUPS;
  protected readonly chartRanges = CHART_RANGES;
  protected readonly indexTabs = ['Major Indices', 'All Indices', 'Sectors', 'Futures'];
  protected readonly indexTab = signal('Major Indices');
  protected readonly activeGroup = signal(MARKET_GROUPS[0]);
  protected readonly chartRange = signal(CHART_RANGES[0]);
  protected readonly now = signal(Date.now());
  protected readonly region = computed(() => this.activeGroup().regions[0]);
  protected readonly selectedRegion = computed(
    () => MARKET_REGIONS.find((r) => r.code === this.region()) ?? MARKET_REGIONS[0],
  );

  protected readonly summary = rxResource({
    params: () => this.region(),
    stream: ({ params }) => this.marketApi.getSummary(params),
  });
  protected readonly benchmarkChart = rxResource({
    params: () => ({ symbol: this.selectedRegion().benchmark, range: this.chartRange() }),
    stream: ({ params }) =>
      this.chartApi.getChart(params.symbol, {
        range: params.range.range,
        interval: params.range.interval,
      }),
  });
  protected readonly yearChart = rxResource({
    params: () => this.selectedRegion().benchmark,
    stream: ({ params }) => this.chartApi.getChart(params, { range: '1y', interval: '1d' }),
  });
  protected readonly globalSummaries = rxResource({
    stream: () =>
      forkJoin(
        REGIONS.map((code) => this.marketApi.getSummary(code).pipe(catchError(() => of(null)))),
      ),
  });
  protected readonly heatmapData = rxResource({
    stream: () =>
      forkJoin(
        HEAT_REGIONS.map((r) =>
          forkJoin(
            r.symbols.map((sym) =>
              this.chartApi.getChart(sym, { range: 'ytd', interval: '1d' }).pipe(
                map((res) => perfFromCandles(res.candles)),
                catchError(() => of<SymbolPerf | null>(null)),
              ),
            ),
          ).pipe(
            map((list): HeatPerf => {
              const ok = list.filter((x): x is SymbolPerf => x !== null);
              const avg = (pick: (p: SymbolPerf) => number) =>
                ok.length ? ok.reduce((s, p) => s + pick(p), 0) / ok.length : null;
              return {
                region: r.label,
                flag: r.flag,
                change: avg((p) => p.day),
                ytd: avg((p) => p.ytd),
                countries: r.countries,
              };
            }),
          ),
        ),
      ),
  });
  protected readonly instruments = rxResource({
    stream: () =>
      forkJoin(
        INSTRUMENTS.map((i) =>
          this.chartApi.getChart(i.symbol, { range: '5d', interval: '1d' }).pipe(
            map((res): InstrumentQuote => {
              const closes = res.candles.map((c) => c.close).filter((v): v is number => v !== null);
              const price = closes.length ? closes[closes.length - 1] : null;
              const prev = closes.length > 1 ? closes[closes.length - 2] : null;
              const change = price !== null && prev !== null ? price - prev : null;
              return {
                ...i,
                price,
                change,
                pct: change !== null && prev ? (change / prev) * 100 : null,
                closes,
                currency: res.currency ?? '',
              };
            }),
            catchError(() =>
              of<InstrumentQuote>({
                ...i,
                price: null,
                change: null,
                pct: null,
                closes: [],
                currency: '',
              }),
            ),
          ),
        ),
      ),
  });
  protected readonly sessions = rxResource({ stream: () => this.marketApi.getSessions() });
  protected readonly marketNews = rxResource({
    params: () => this.region(),
    stream: ({ params }) => this.newsApi.forRegion(params, 4),
  });

  protected readonly apiError = computed(() =>
    toDisplayError(this.summary.error() ?? this.sessions.error()),
  );

  protected readonly globalIndices = computed<GlobalIndex[]>(() =>
    (this.globalSummaries.value() ?? [])
      .filter((s): s is MarketSummary => s !== null)
      .flatMap((s) => {
        const region = MARKET_REGIONS.find((r) => r.code === s.region) ?? {
          label: s.region,
          flag: '🌐',
        };
        return s.indices.map((index) => ({
          ...this.withLiveQuote(index),
          region: region.label,
          flag: region.flag,
        }));
      }),
  );
  protected readonly tableIndices = computed(() => {
    const all = this.globalIndices();
    const tab = this.indexTab();
    return tab === 'Major Indices' ? all.slice(0, 10) : tab === 'All Indices' ? all : [];
  });
  protected readonly selectedIndices = computed(() =>
    (this.summary.value()?.indices ?? []).map((i) => this.withLiveQuote(i)),
  );
  protected readonly benchmarkIndex = computed(() => {
    const list = this.selectedIndices();
    return list.find((i) => i.symbol === this.selectedRegion().benchmark) ?? list[0] ?? null;
  });
  protected readonly topGainers = computed(() =>
    [...this.globalIndices()]
      .sort((a, b) => (b.changePercent ?? -Infinity) - (a.changePercent ?? -Infinity))
      .slice(0, 5),
  );
  protected readonly topLosers = computed(() =>
    [...this.globalIndices()]
      .sort((a, b) => (a.changePercent ?? Infinity) - (b.changePercent ?? Infinity))
      .slice(0, 5),
  );
  protected readonly regionalPerformance = computed<HeatPerf[]>(
    () => this.heatmapData.value() ?? [],
  );

  protected readonly stats = computed(() => {
    const c = (this.yearChart.value()?.candles ?? []).filter((x) => x.close !== null);
    if (!c.length) return null;
    const last = c[c.length - 1];
    const prev = c.length > 1 ? c[c.length - 2] : null;
    const highs = c.map((x) => x.high).filter((v): v is number => v !== null);
    const lows = c.map((x) => x.low).filter((v): v is number => v !== null);
    return {
      open: last.open,
      prevClose: prev?.close ?? null,
      dayHigh: last.high,
      dayLow: last.low,
      high52: highs.length ? Math.max(...highs) : null,
      low52: lows.length ? Math.min(...lows) : null,
    };
  });
  protected readonly headerPrice = computed(() => {
    const idx = this.benchmarkIndex();
    if (idx?.regularMarketPrice != null)
      return { price: idx.regularMarketPrice, change: idx.change, pct: idx.changePercent };
    const c = (this.yearChart.value()?.candles ?? []).filter((x) => x.close !== null);
    if (c.length < 2) return null;
    const price = c[c.length - 1].close!;
    const prev = c[c.length - 2].close!;
    return { price, change: price - prev, pct: ((price - prev) / prev) * 100 };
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
    return { active, label: `Market ${active ? 'Open' : 'Closed'} (${ex})`, note };
  });

  readonly formatNumber = formatNumber;
  readonly formatPercent = formatPercent;

  constructor() {
    const clockTimer = setInterval(() => this.now.set(Date.now()), 1_000);
    const resize = () => {
      this.worldMapChart?.resize();
      this.mainChart?.resize();
    };
    window.addEventListener('resize', resize);
    this.destroyRef.onDestroy(() => {
      clearInterval(clockTimer);
      window.removeEventListener('resize', resize);
      this.worldMapChart?.dispose();
      this.mainChart?.dispose();
      this.liveSubscription?.unsubscribe();
    });

    afterNextRender(() => {
      void fetch('https://cdn.jsdelivr.net/gh/apache/echarts-www@master/asset/map/json/world.json')
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('World map unavailable'))))
        .then((geo: object) => this.worldGeoJson.set(geo))
        .catch(() => {
          /* regional table stays usable if the CDN is unavailable */
        });
    });

    effect(() => this.renderMainChart());
    effect(() => this.renderWorldMap());
    effect(() => {
      const symbols = [
        ...new Set(
          (this.globalSummaries.value() ?? [])
            .flatMap((s) => s?.indices.map((i) => i.symbol) ?? [])
            .filter((s): s is string => Boolean(s)),
        ),
      ];
      this.restartLiveStream(symbols);
    });
  }

  setMarketGroup(group: MarketGroup): void {
    this.activeGroup.set(group);
  }
  setRange(r: ChartRange): void {
    this.chartRange.set(r);
  }
  retry(): void {
    this.summary.reload();
    this.sessions.reload();
    this.benchmarkChart.reload();
    this.yearChart.reload();
    this.globalSummaries.reload();
    this.instruments.reload();
    this.heatmapData.reload();
  }

  isActive(s: MarketSession): boolean {
    return s.continuous || ['OPEN', 'PRE_MARKET', 'AFTER_HOURS'].includes(s.state);
  }
  tone(v: number | null | undefined): string {
    return v == null ? '' : v >= 0 ? 'up' : 'down';
  }
  headerDate(): string {
    const d = new Date(this.now());
    const date = d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const time = d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Kolkata' ? 'IST' : '';
    return `${date}  ${time} ${tz}`.trim();
  }
  money(v: number | null, currency: string): string {
    if (v === null) return '—';
    return `${CURRENCY_SIGN[currency] ?? ''}${formatNumber(v)}`;
  }

  sparkFromCloses(values: number[]): string {
    if (values.length < 2) return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values
      .map(
        (v, i) =>
          `${((i / (values.length - 1)) * 100).toFixed(1)},${(26 - ((v - min) / span) * 22).toFixed(1)}`,
      )
      .join(' ');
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
    const data = this.benchmarkChart.value();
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
    const longRange = key === '5Y' || key === 'Max';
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

  private renderWorldMap(): void {
    const host = this.worldMapHost()?.nativeElement;
    const geoJson = this.worldGeoJson();
    const performance = this.regionalPerformance();
    if (!host || !geoJson) return;

    if (!this.mapRegistered) {
      echarts.registerMap('stocklens-world', geoJson as Parameters<typeof echarts.registerMap>[1]);
      this.mapRegistered = true;
    }
    let chart = this.worldMapChart;
    if (!chart || host !== this.worldMapHostEl) {
      chart?.dispose();
      chart = echarts.init(host, undefined, { renderer: 'svg' });
      this.worldMapChart = chart;
      this.worldMapHostEl = host;
    }

    const mapData = performance.flatMap((p) =>
      typeof p.change === 'number' && Number.isFinite(p.change)
        ? p.countries.map((name) => ({ name, value: p.change as number, region: p.region }))
        : [],
    );

    chart.setOption(
      {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'item',
          backgroundColor: '#071d30',
          borderColor: '#28516f',
          borderWidth: 1,
          padding: [8, 12],
          textStyle: { color: '#e2e8f0', fontSize: 12 },
          formatter: (item: { name: string; value?: unknown; data?: { region?: string } }) => {
            const v =
              typeof item.value === 'number' && Number.isFinite(item.value) ? item.value : null;
            const text =
              v === null ? 'No market data' : `${v >= 0 ? '+' : ''}${v.toFixed(2)}% today`;
            const col = v === null ? '#94a3b8' : v >= 0 ? '#34d399' : '#fb7185';
            return `<b>${item.name}</b><br/>${item.data?.region ?? ''}<br/><span style="color:${col}">${text}</span>`;
          },
        },
        visualMap: {
          show: false,
          min: -3,
          max: 3,
          inRange: { color: ['#c4414f', '#5b6770', '#1fae6b'] },
        },
        series: [
          {
            type: 'map',
            map: 'stocklens-world',
            roam: false,
            zoom: 1.12,
            aspectScale: 0.95,
            nameMap: {
              'United States of America': 'United States',
              'Hong Kong S.A.R.': 'Hong Kong',
            },
            label: { show: false },
            itemStyle: { areaColor: '#3a4a56', borderColor: '#0b2234', borderWidth: 0.6 },
            emphasis: {
              label: { show: false },
              itemStyle: { areaColor: '#38bdf8', borderColor: '#e2e8f0', borderWidth: 0.8 },
            },
            select: { disabled: true },
            data: mapData,
          },
        ],
      },
      { notMerge: true },
    );
  }

  private withLiveQuote(index: MarketIndex): MarketIndex {
    const live = index.symbol ? this.streamedQuotes()[index.symbol] : undefined;
    return live
      ? {
          ...index,
          regularMarketPrice: live.regularMarketPrice,
          change: live.change,
          changePercent: live.changePercent,
        }
      : index;
  }

  private restartLiveStream(symbols: string[]): void {
    this.liveSubscription?.unsubscribe();
    if (!symbols.length) return;
    this.streamState.set('connecting');
    this.liveSubscription = this.streamingApi
      .streamQuotes(symbols)
      .pipe(
        retry({
          delay: (_e, count) => {
            this.streamState.set('reconnecting');
            return timer(Math.min(1_000 * 2 ** Math.min(count - 1, 4), 15_000));
          },
        }),
      )
      .subscribe({
        next: (quote) => {
          this.streamedQuotes.update((q) => ({ ...q, [quote.symbol]: quote }));
          this.streamState.set('live');
        },
        error: () => this.streamState.set('unavailable'),
      });
  }
}
