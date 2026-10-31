import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideRefreshCw, LucideTriangleAlert } from '@lucide/angular';

@Component({
  selector: 'app-error-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideTriangleAlert, LucideRefreshCw],
  templateUrl: './error-state.html',
  styleUrl: './error-state.css',
})
export class ErrorState {
  readonly title = input('Something went wrong');
  readonly message = input<string | undefined>(undefined);
  readonly code = input<string | undefined>(undefined);
  readonly retryable = input(true);
  readonly retry = output<void>();
}
