import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { toDisplayError } from '../../core/api/api-exception';
import { ScreenerApi } from '../../core/api/screener-api';
import { ScreenerRequest, ScreenerResult } from '../../core/models/screener.models';
import { CurrentSymbol } from '../../core/services/current-symbol';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { EndpointHeader } from '../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../shared/components/error-state/error-state';
import { ExportControls } from '../../shared/components/export-controls/export-controls';
import { LoadingSkeleton } from '../../shared/components/loading-skeleton/loading-skeleton';
import { MarketDataTable, TableColumn } from '../../shared/components/market-data-table/market-data-table';
import { ParameterForm } from '../../shared/components/parameter-form/parameter-form';
import { formatCompact, formatNumber, formatPercent } from '../../shared/utils/format';

const REGIONS = ['US', 'GB', 'IN', 'CA', 'AU', 'DE', 'FR', 'JP', 'HK', 'SG'];
const QUOTE_TYPES = ['EQUITY', 'ETF', 'INDEX', 'MUTUALFUND'];
const FIELDS = ['regularMarketPrice', 'regularMarketChangePercent', 'marketCap', 'peRatio', 'regularMarketVolume'];
const OPERATORS = ['GT', 'GTE', 'LT', 'LTE', 'EQ', 'BTWN'];

type ScreenerResultItem = ScreenerResult['items'][number];

@Component({
  selector: 'app-screener-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    EmptyState,
    EndpointHeader,
    ErrorState,
    ExportControls,
    LoadingSkeleton,
    MarketDataTable,
    ParameterForm,
  ],
  templateUrl: './screener-page.html',
})
export class ScreenerPage {
  private readonly screenerApi = inject(ScreenerApi);
  private readonly router = inject(Router);
  private readonly currentSymbol = inject(CurrentSymbol);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly regions = REGIONS;
  protected readonly quoteTypes = QUOTE_TYPES;
  protected readonly fields = FIELDS;
  protected readonly operators = OPERATORS;

  protected readonly form = this.fb.group({
    region: this.fb.control('US'),
    quoteType: this.fb.control('EQUITY'),
    criteria: this.fb.array([this.buildCriterionGroup()]),
  });

  protected get criteriaArray() {
    return this.form.controls.criteria;
  }

  private readonly submittedRequest = signal<ScreenerRequest | null>(null);

  protected readonly results = rxResource({
    params: () => this.submittedRequest(),
    stream: ({ params }) => (params ? this.screenerApi.screen(params) : of(null)),
  });

  protected readonly apiError = computed(() => toDisplayError(this.results.error()));

  protected readonly columns: TableColumn<ScreenerResultItem>[] = [
    { key: 'symbol', label: 'Symbol' },
    { key: 'shortName', label: 'Name' },
    { key: 'regularMarketPrice', label: 'Price', align: 'right', format: (r) => formatNumber(r.regularMarketPrice) },
    { key: 'changePercent', label: 'Change %', align: 'right', format: (r) => formatPercent(r.changePercent) },
    { key: 'marketCap', label: 'Market Cap', align: 'right', format: (r) => formatCompact(r.marketCap) },
    { key: 'exchange', label: 'Exchange' },
  ];

  protected readonly rowKeyFn = (row: ScreenerResultItem): string => row.symbol;

  private buildCriterionGroup(field = FIELDS[0], operator = OPERATORS[0], value = '') {
    return this.fb.group({
      field: this.fb.control(field),
      operator: this.fb.control(operator),
      value: this.fb.control(value, Validators.required),
    });
  }

  addCriterion(): void {
    this.criteriaArray.push(this.buildCriterionGroup());
  }

  removeCriterion(index: number): void {
    this.criteriaArray.removeAt(index);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    this.submittedRequest.set({
      region: raw.region,
      quoteType: raw.quoteType,
      criteria: raw.criteria,
      size: 25,
      offset: 0,
    });
  }

  resetForm(): void {
    this.form.reset({ region: 'US', quoteType: 'EQUITY' });
    while (this.criteriaArray.length > 0) {
      this.criteriaArray.removeAt(0);
    }
    this.criteriaArray.push(this.buildCriterionGroup('regularMarketChangePercent', 'GT', '0'));
    this.submittedRequest.set(null);
  }

  viewSymbol(symbol: string): void {
    this.currentSymbol.set(symbol);
    this.router.navigate(['/asset', symbol]);
  }

  retry(): void {
    this.results.reload();
  }
}
