import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideRotateCcw, LucidePlay } from '@lucide/angular';

/**
 * Consistent chrome around an endpoint's parameter form: projects the actual
 * fields (which differ per screen) and standardizes the execute/reset actions.
 *
 * Deliberately NOT a <form> itself -- the host page owns the real <form
 * [formGroup]> element so formControlName directives on projected fields stay
 * in the same template/DI context as the FormGroupDirective. The submit
 * button here has type="submit" and relies on native DOM form association.
 */
@Component({
  selector: 'app-parameter-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucidePlay, LucideRotateCcw],
  templateUrl: './parameter-form.html',
})
export class ParameterForm {
  readonly submitLabel = input('Fetch Data');
  readonly submitting = input(false);
  readonly submitDisabled = input(false);
  readonly showReset = input(true);

  readonly reset = output<void>();
}
