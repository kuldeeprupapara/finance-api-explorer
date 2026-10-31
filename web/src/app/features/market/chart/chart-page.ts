import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { toDisplayError } from '../../../core/api/api-exception';
import { ChartApi, ChartQuery } from '../../../core/api/chart-api';
import { HistoricalCandle } from '../../../core/models/market.models';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { CandlestickChart } from '../../../shared/components/candlestick-chart/candlestick-chart';
import { DataFreshnessIndicator } from '../../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { ExportControls } from '../../../shared/components/export-controls/export-controls';
import { FinancialMetricCard } from '../../../shared/components/financial-metric-card/financial-metric-card';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../../shared/components/market-data-table/market-data-table';
import { ParameterForm } from '../../../shared/components/parameter-form/parameter-form';
import { SymbolSearch } from '../../../shared/components/symbol-search/symbol-search';
import { formatCompact, formatEpochDate, formatNumber } from '../../../shared/utils/format';

const RANGES = ['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max'];
const INTERVALS = ['1m', '5m', '15m', '30m', '1h', '1d', '1wk', '1mo', '3mo'];
const SYMBOL_PATTERN = /^[A-Za-z0-9.^=-]{1,15}$/;

/** Cross-field validator: when both dates are set, period1 must be earlier than period2. */
function periodRangeValidator(group: AbstractControl): ValidationErrors | null {
  const period1 = group.get('period1')?.value as string;
  const period2 = group.get('period2')?.value as string;
  if (!period1 || !period2) {
    return null;
  }
  return new Date(period1).getTime() < new Date(period2).getTime() ? null : { periodRange: true };
}

@Component({
  selector: 'app-chart-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CandlestickChart,
    DataFreshnessIndicator,
    EmptyState,
    EndpointHeader,
    ErrorState,
    ExportControls,
    FinancialMetricCard,
    LoadingSkeleton,
    MarketDataTable,
    ParameterForm,
    SymbolSearch,
  ],
  templateUrl: './chart-page.html',
})
export class ChartPage {
  private readonly chartApi = inject(ChartApi);
  private readonly currentSymbol = inject(CurrentSymbol);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly ranges = RANGES;
  protected readonly intervals = INTERVALS;
  protected readonly chartView = signal<'candlestick' | 'line'>('candlestick');
  protected readonly advancedOpen = signal(false);

  protected readonly form = this.fb.group(
    {
      symbol: this.fb.control(this.currentSymbol.symbol(), [Validators.required, Validators.pattern(SYMBOL_PATTERN)]),
      range: this.fb.control('3mo'),
      interval: this.fb.control('1d'),
      period1: this.fb.control(''),
      period2: this.fb.control(''),
      includeDividends: this.fb.control(true),
      includeSplits: this.fb.control(true),
      includeAdjustedClose: this.fb.control(true),
    },
    { validators: periodRangeValidator },
  );

  private readonly query = signal<ChartQuery & { symbol: string }>(this.toQuery());

  protected readonly chart = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.chartApi.getChart(params.symbol, params),
  });

  protected readonly apiError = computed(() => toDisplayError(this.chart.error()));

  protected readonly tableColumns: TableColumn<HistoricalCandle>[] = [
    { key: 'timestamp', label: 'Date', format: (r) => formatEpochDate(r.timestamp) },
    { key: 'open', label: 'Open', align: 'right', format: (r) => formatNumber(r.open) },
    { key: 'high', label: 'High', align: 'right', format: (r) => formatNumber(r.high) },
    { key: 'low', label: 'Low', align: 'right', format: (r) => formatNumber(r.low) },
    { key: 'close', label: 'Close', align: 'right', format: (r) => formatNumber(r.close) },
    { key: 'adjustedClose', label: 'Adj Close', align: 'right', format: (r) => formatNumber(r.adjustedClose) },
    { key: 'volume', label: 'Volume', align: 'right', format: (r) => formatCompact(r.volume) },
  ];

  protected readonly rowKeyFn = (row: HistoricalCandle): number => row.timestamp;

  readonly formatNumber = formatNumber;
  readonly formatCompact = formatCompact;

  protected readonly latestCandle = computed(() => {
    const candles = this.chart.value()?.candles ?? [];
    return candles.length ? candles[candles.length - 1] : null;
  });

  onSymbolSelected(symbol: string): void {
    this.form.controls.symbol.setValue(symbol.toUpperCase());
    this.currentSymbol.set(symbol);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.currentSymbol.set(this.form.controls.symbol.value);
    this.query.set(this.toQuery());
  }

  resetForm(): void {
    this.form.reset({
      symbol: this.currentSymbol.symbol(),
      range: '3mo',
      interval: '1d',
      period1: '',
      period2: '',
      includeDividends: true,
      includeSplits: true,
      includeAdjustedClose: true,
    });
  }

  retry(): void {
    this.chart.reload();
  }

  private toQuery(): ChartQuery & { symbol: string } {
    const raw = this.form.getRawValue();
    const period1 = raw.period1 ? Math.floor(new Date(raw.period1).getTime() / 1000) : undefined;
    const period2 = raw.period2 ? Math.floor(new Date(raw.period2).getTime() / 1000) : undefined;
    return {
      symbol: raw.symbol.trim().toUpperCase() || 'AAPL',
      range: raw.range,
      interval: raw.interval,
      period1,
      period2,
      events: raw.includeDividends || raw.includeSplits,
      includeAdjustedClose: raw.includeAdjustedClose,
    };
  }
}
