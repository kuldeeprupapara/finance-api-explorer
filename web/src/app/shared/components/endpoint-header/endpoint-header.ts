import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-endpoint-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './endpoint-header.html',
})
export class EndpointHeader {
  readonly title = input.required<string>();
  readonly description = input<string | undefined>(undefined);
  readonly backendRoute = input<string | undefined>(undefined);
}
