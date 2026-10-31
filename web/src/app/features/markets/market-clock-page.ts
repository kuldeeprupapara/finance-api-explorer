import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import { MarketApi } from '../../core/api/market-api';
import { ErrorState } from '../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../shared/components/loading-skeleton/loading-skeleton';
import { toDisplayError } from '../../core/api/api-exception';
import { MarketSession } from '../../core/models/market.models';

type ExFilter = 'ALL' | 'OPEN' | 'CLOSED' | 'UPCOMING';
interface RegionTab { label: string; match: (s: MarketSession, country: string) => boolean; }
interface Seg { left: number; width: number; }
interface Holiday { name: string; exchanges: string; date: string; }

const EUROPE = ['Europe', 'United Kingdom', 'Germany'];
const inRegion = (...keys: string[]) => (s: MarketSession) => {
  const r = (s.region ?? '').toLowerCase();
  return keys.some((k) => r.includes(k));
};

const HOLIDAYS: Holiday[] = [
  { name: 'Diwali (Muhurat Trading)', exchanges: 'NSE, BSE', date: '2026-11-10' },
  { name: 'Thanksgiving Day', exchanges: 'NYSE, NASDAQ', date: '2026-11-26' },
  { name: 'Christmas Day', exchanges: 'Global (Major Exchanges)', date: '2026-12-25' },
  { name: "New Year's Day", exchanges: 'Global (Major Exchanges)', date: '2027-01-01' },
];

const MAP_W = 800;
const MAP_H = 420;
const projection = geoNaturalEarth1().fitExtent([[12, 12], [MAP_W - 12, MAP_H - 12]], { type: 'Sphere' });
const pathGen = geoPath(projection);
const CITY_DEFS = [
  { name: 'New York', tz: 'America/New_York', lon: -74.0, lat: 40.7 },
  { name: 'London', tz: 'Europe/London', lon: -0.12, lat: 51.5 },
  { name: 'Mumbai', tz: 'Asia/Kolkata', lon: 72.88, lat: 19.07 },
  { name: 'Tokyo', tz: 'Asia/Tokyo', lon: 139.7, lat: 35.7 },
  { name: 'Sydney', tz: 'Australia/Sydney', lon: 151.2, lat: -33.9 },
];

@Component({
  selector: 'app-market-clock-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ErrorState, LoadingSkeleton],
  templateUrl: './market-clock-page.html',
  styleUrl: './market-clock-page.css',
})
export class MarketClockPage {
  private readonly marketApi = inject(MarketApi);

  protected readonly tabs: RegionTab[] = [
    { label: 'Global', match: () => true },
    { label: 'India', match: (_s, c) => c === 'India' },
    { label: 'United States', match: (_s, c) => c === 'USA' },
    { label: 'Europe', match: (s, c) => EUROPE.includes(c) || inRegion('europe')(s) },
    { label: 'Asia Pacific', match: inRegion('asia', 'pacific') },
    { label: 'Middle East', match: inRegion('middle') },
    { label: 'Latin America', match: inRegion('latin', 'south america') },
    { label: 'Africa', match: inRegion('africa') },
  ];
  protected readonly filters: { key: ExFilter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'OPEN', label: 'Open' },
    { key: 'CLOSED', label: 'Closed' },
    { key: 'UPCOMING', label: 'Upcoming' },
  ];

  protected readonly mapW = MAP_W;
  protected readonly mapH = MAP_H;
  protected readonly graticulePath = pathGen(geoGraticule10()) ?? '';
  protected readonly spherePath = pathGen({ type: 'Sphere' }) ?? '';
  protected readonly landPath = signal('');
  protected readonly pins = CITY_DEFS.map((c) => {
    const [x, y] = projection([c.lon, c.lat]) ?? [0, 0];
    const left = x > MAP_W * 0.82;
    return { ...c, x, y, dx: left ? -10 : 10, anchor: left ? 'end' : 'start' };
  });

  protected readonly region = signal('Global');
  protected readonly exchangeFilter = signal<ExFilter>('ALL');
  protected readonly now = signal(Date.now());
  protected readonly sessions = rxResource({ stream: () => this.marketApi.getSessions() });
  protected readonly apiError = computed(() => toDisplayError(this.sessions.error()));
  protected readonly viewerTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  protected readonly viewerTzLabel = this.viewerTz === 'Asia/Kolkata' ? 'IST' : this.viewerTz;

  protected readonly visibleSessions = computed(() => {
    const tab = this.tabs.find((t) => t.label === this.region()) ?? this.tabs[0];
    return (this.sessions.value() ?? []).filter((s) => tab.match(s, this.country(s)));
  });
  protected readonly openSessions = computed(() => this.visibleSessions().filter((s) => this.isActive(s)));
  protected readonly closedSessions = computed(() => this.visibleSessions().filter((s) => !this.isActive(s)));
  protected readonly featuredSessions = computed(() => this.visibleSessions().slice(0, 4));
  protected readonly laneSessions = computed(() => this.visibleSessions().slice(0, 5));
  protected readonly tableSessions = computed(() => {
    const f = this.exchangeFilter();
    const now = this.now();
    return this.visibleSessions().filter((s) => {
      if (f === 'ALL') return true;
      if (f === 'OPEN') return this.isActive(s);
      if (f === 'CLOSED') return !this.isActive(s);
      return !this.isActive(s) && s.state !== 'HOLIDAY' && !!s.nextOpenEpoch && s.nextOpenEpoch * 1000 - now < 24 * 3_600_000;
    });
  });
  protected readonly nextToOpen = computed(() =>
    this.closedSessions()
      .filter((s) => !!s.nextOpenEpoch)
      .sort((a, b) => a.nextOpenEpoch! - b.nextOpenEpoch!)
      .slice(0, 5));
  protected readonly recentlyClosed = computed(() =>
    this.closedSessions()
      .filter((s) => !!s.lastCloseEpoch)
      .sort((a, b) => b.lastCloseEpoch! - a.lastCloseEpoch!)
      .slice(0, 5));
  protected readonly upcomingHolidays = computed(() => {
    const cutoff = this.now() - 86_400_000;
    return HOLIDAYS.filter((h) => new Date(h.date + 'T00:00:00').getTime() >= cutoff).slice(0, 4);
  });
  protected readonly dayStart = computed(() => {
    const d = new Date(this.now());
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });
  protected readonly nowPct = computed(() => ((this.now() - this.dayStart()) / 86_400_000) * 100);

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1_000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));

    fetch('maps/land-110m.json')
      .then((r) => r.json())
      .then((topo) => this.landPath.set(pathGen(feature(topo, topo.objects.land)) ?? ''))
      .catch(() => this.landPath.set(''));
  }

  stateClass(state: string): string {
    return state === 'OPEN' ? 'open'
      : state === 'PRE_MARKET' || state === 'AFTER_HOURS' ? 'extended'
        : state === 'HOLIDAY' ? 'holiday' : 'closed';
  }
  isActive(s: MarketSession): boolean {
    return s.continuous || ['OPEN', 'PRE_MARKET', 'AFTER_HOURS'].includes(s.state);
  }
  sessionLabel(s: MarketSession): string {
    if (s.continuous) return 'Open 24/7';
    const t = s.state.replace('_', ' ').toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  transitionLabel(s: MarketSession): string {
    const target = this.isActive(s) ? s.nextCloseEpoch : s.nextOpenEpoch;
    if (!target) return s.continuous ? 'Always trading' : 'Schedule unavailable';
    const m = Math.max(0, Math.round((target * 1000 - this.now()) / 60_000));
    if (m < 1) return this.isActive(s) ? 'Closes shortly' : 'Opens shortly';
    return `${this.isActive(s) ? 'Closes' : 'Opens'} in ${this.dur(m)}`;
  }
  opensIn(s: MarketSession): string {
    if (!s.nextOpenEpoch) return '—';
    return this.dur(Math.max(0, Math.round((s.nextOpenEpoch * 1000 - this.now()) / 60_000)));
  }
  sessionLength(s: MarketSession): string {
    return s.openEpoch && s.closeEpoch ? this.dur(Math.round((s.closeEpoch - s.openEpoch) / 60)) : '—';
  }
  private dur(min: number): string {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
  }

  private fmt(ms: number, tz: string, o: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz, ...o }).format(ms);
  }
  headerDate(): string {
    const d = this.fmt(this.now(), this.viewerTz, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).replace(',', '');
    return `${d}  ${this.clock(this.viewerTz)} ${this.viewerTzLabel}`;
  }
  clock(tz: string): string {
    return this.fmt(this.now(), tz, { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  zoneAbbr(tz: string): string {
    return this.fmt(this.now(), tz, { timeZoneName: 'short' }).split(' ').pop() ?? '';
  }
  zoneDate(tz: string): string {
    return this.fmt(this.now(), tz, { weekday: 'short', month: 'short', day: '2-digit' });
  }
  localRange(s: MarketSession): string {
    if (s.continuous) return '24 / 7';
    if (!s.openEpoch || !s.closeEpoch) return '—';
    const o: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    return `${this.fmt(s.openEpoch * 1000, s.timezone, o)} - ${this.fmt(s.closeEpoch * 1000, s.timezone, o)}`;
  }
  viewerTime(epochSec?: number | null): string {
    return epochSec ? this.fmt(epochSec * 1000, this.viewerTz, { hour: '2-digit', minute: '2-digit', hour12: true }) : '—';
  }
  holidayDate(iso: string): string {
    return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  }

  segments(s: MarketSession): Seg[] {
    if (s.continuous) return [{ left: 0, width: 100 }];
    if (!s.openEpoch || !s.closeEpoch) return [];
    const day = 86_400_000;
    const start = this.dayStart();
    let a = ((s.openEpoch * 1000 - start) / day) * 100;
    let b = ((s.closeEpoch * 1000 - start) / day) * 100;
    const shift = Math.floor(a / 100) * 100;
    a -= shift; b -= shift;
    const out: Seg[] = [];
    for (const off of [0, -100]) {
      const l = Math.max(0, a + off);
      const r = Math.min(100, b + off);
      if (r > l) out.push({ left: l, width: r - l });
    }
    return out;
  }
  laneRange(s: MarketSession): string {
    if (s.continuous) return '24 / 7';
    return s.openEpoch && s.closeEpoch
      ? `${this.viewerTime(s.openEpoch)} - ${this.viewerTime(s.closeEpoch)} ${this.viewerTzLabel}`
      : '';
  }

  pinOpen(tz: string): boolean {
    return (this.sessions.value() ?? []).some((s) => s.timezone === tz && this.isActive(s));
  }

  spark(s: MarketSession): string {
    let seed = [...s.exchangeId].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let y = 16;
    const pts: string[] = [];
    for (let x = 0; x <= 100; x += 5) {
      y = Math.min(26, Math.max(4, y + (rnd() - 0.5) * 8));
      pts.push(`${x},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }

  flag(s: MarketSession): string {
    const k = `${s.exchangeId} ${s.exchangeName}`.toUpperCase();
    if (k.includes('NSE') || k.includes('BSE') || k.includes('INDIA')) return '🇮🇳';
    if (k.includes('NYSE') || k.includes('NASDAQ') || k.includes('NEW YORK')) return '🇺🇸';
    if (k.includes('LSE') || k.includes('LONDON')) return '🇬🇧';
    if (k.includes('TSE') || k.includes('TOKYO')) return '🇯🇵';
    if (k.includes('HK')) return '🇭🇰';
    if (k.includes('ASX') || k.includes('SYDNEY')) return '🇦🇺';
    if (k.includes('SSE') || k.includes('SHANGHAI')) return '🇨🇳';
    if (k.includes('SGX')) return '🇸🇬';
    if (k.includes('XETRA') || k.includes('DEUTSCHE')) return '🇩🇪';
    if (k.includes('EURONEXT')) return '🇪🇺';
    return '🌐';
  }
  country(s: MarketSession): string {
    const k = `${s.exchangeId} ${s.exchangeName}`.toUpperCase();
    if (k.includes('NSE') || k.includes('BSE') || k.includes('INDIA')) return 'India';
    if (k.includes('NYSE') || k.includes('NASDAQ') || k.includes('NEW YORK')) return 'USA';
    if (k.includes('LSE') || k.includes('LONDON')) return 'United Kingdom';
    if (k.includes('TSE') || k.includes('TOKYO')) return 'Japan';
    if (k.includes('HK')) return 'Hong Kong';
    if (k.includes('ASX') || k.includes('SYDNEY')) return 'Australia';
    if (k.includes('SSE') || k.includes('SHANGHAI')) return 'China';
    if (k.includes('SGX')) return 'Singapore';
    if (k.includes('XETRA') || k.includes('DEUTSCHE')) return 'Germany';
    if (k.includes('EURONEXT')) return 'Europe';
    return s.region;
  }
  shortName(s: MarketSession): string {
    return s.exchangeId || s.exchangeName;
  }

  retry(): void {
    this.sessions.reload();
  }
}
