import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { toDisplayError } from '../../../core/api/api-exception';
import { CompanyApi } from '../../../core/api/company-api';
import { CurrentSymbol } from '../../../core/services/current-symbol';
import { DataFreshnessIndicator } from '../../../shared/components/data-freshness-indicator/data-freshness-indicator';
import { EndpointHeader } from '../../../shared/components/endpoint-header/endpoint-header';
import { ErrorState } from '../../../shared/components/error-state/error-state';
import { LoadingSkeleton } from '../../../shared/components/loading-skeleton/loading-skeleton';

@Component({
  selector: 'app-company-profile-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DataFreshnessIndicator, EndpointHeader, ErrorState, LoadingSkeleton],
  templateUrl: './company-profile-page.html',
})
export class CompanyProfilePage {
  readonly symbol = input.required<string>();

  private readonly companyApi = inject(CompanyApi);
  private readonly currentSymbol = inject(CurrentSymbol);

  protected readonly profile = rxResource({
    params: () => this.symbol(),
    stream: ({ params }) => this.companyApi.getProfile(params),
  });

  constructor() {
    effect(() => this.currentSymbol.set(this.symbol()));
  }

  protected readonly apiError = computed(() => toDisplayError(this.profile.error()));

  retry(): void {
    this.profile.reload();
  }
}
