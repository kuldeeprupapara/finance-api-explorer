import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideMinus, LucideTrendingDown, LucideTrendingUp } from '@lucide/angular';

@Component({
  selector: 'app-financial-metric-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideMinus, LucideTrendingDown, LucideTrendingUp],
  templateUrl: './financial-metric-card.html',
})
export class FinancialMetricCard {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly trend = input<'up' | 'down' | 'flat' | undefined>(undefined);
  readonly trendLabel = input<string | undefined>(undefined);
  readonly hint = input<string | undefined>(undefined);
}
