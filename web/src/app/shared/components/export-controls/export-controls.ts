import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideFileDown } from '@lucide/angular';
import { downloadCsv } from '../../utils/csv-export';

@Component({
  selector: 'app-export-controls',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideFileDown],
  templateUrl: './export-controls.html',
})
export class ExportControls<T extends object> {
  readonly rows = input.required<ReadonlyArray<T>>();
  readonly filename = input('export.csv');
  readonly disabled = input(false);

  export(): void {
    downloadCsv(this.filename(), this.rows());
  }
}
