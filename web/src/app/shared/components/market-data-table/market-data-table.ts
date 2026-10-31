import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideArrowDown, LucideArrowUp, LucideArrowUpDown, LucideSearch } from '@lucide/angular';

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  format?: (row: T) => string;
  sortValue?: (row: T) => string | number | null;
  /** Semantic presentation for a cell, such as positive/negative market movement. */
  cellClass?: (row: T) => string;
}

@Component({
  selector: 'app-market-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, LucideArrowDown, LucideArrowUp, LucideArrowUpDown, LucideSearch],
  templateUrl: './market-data-table.html',
})
export class MarketDataTable<T extends object> {
  readonly columns = input.required<TableColumn<T>[]>();
  readonly rows = input.required<T[]>();
  readonly filterable = input(true);
  readonly clickable = input(false);
  readonly rowKey = input<(row: T) => string | number>((row) => JSON.stringify(row));
  readonly rowClick = output<T>();

  protected readonly filterTerm = signal('');
  protected readonly sortKey = signal<string | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');

  protected readonly filteredSortedRows = computed(() => {
    let rows = [...this.rows()];
    const term = this.filterTerm().trim().toLowerCase();
    if (term) {
      rows = rows.filter((row) => Object.values(asRecord(row)).some((v) => String(v ?? '').toLowerCase().includes(term)));
    }
    const key = this.sortKey();
    if (key) {
      const column = this.columns().find((c) => c.key === key);
      const direction = this.sortDirection() === 'asc' ? 1 : -1;
      rows.sort((a, b) => {
        const av = column?.sortValue ? column.sortValue(a) : (asRecord(a)[key] as string | number | null);
        const bv = column?.sortValue ? column.sortValue(b) : (asRecord(b)[key] as string | number | null);
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        return av < bv ? -1 * direction : av > bv ? 1 * direction : 0;
      });
    }
    return rows;
  });

  sortBy(key: string): void {
    if (this.sortKey() === key) {
      this.sortDirection.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortKey.set(key);
      this.sortDirection.set('asc');
    }
  }

  cellValue(row: T, column: TableColumn<T>): string {
    if (column.format) {
      return column.format(row);
    }
    const value = asRecord(row)[column.key];
    return value === null || value === undefined ? '—' : String(value);
  }

  cellClasses(row: T, column: TableColumn<T>): string {
    return [
      'px-3 py-2.5 font-mono text-[13px] transition-colors',
      column.align === 'right' ? 'text-right' : '',
      column.cellClass?.(row) ?? 'text-slate-700 dark:text-slate-200',
    ].filter(Boolean).join(' ');
  }
}

function asRecord(value: object): Record<string, unknown> {
  return value as Record<string, unknown>;
}
