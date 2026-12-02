import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

export interface PagerChange {
  pageIndex: number;
  pageSize: number;
}

/** A number is a page (0-based index), 'gap' is the ellipsis between far-apart pages. */
export type PagerItem = number | 'gap';

/** Which page buttons to show: the first, the last, the current one and its neighbours. */
export function pagerItems(pageIndex: number, pageCount: number): PagerItem[] {
  const wanted = new Set([0, pageCount - 1, pageIndex - 1, pageIndex, pageIndex + 1]);
  const pages = [...wanted].filter((p) => p >= 0 && p < pageCount).sort((a, b) => a - b);
  const items: PagerItem[] = [];
  pages.forEach((page, i) => {
    if (i > 0 && page - pages[i - 1] > 1) items.push('gap');
    items.push(page);
  });
  return items;
}

@Component({
  selector: 'app-pager',
  imports: [MatIconModule, MatMenuModule],
  templateUrl: './pager.html',
  styleUrl: './pager.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pager {
  readonly total = input.required<number>();
  readonly pageIndex = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly pageSizeOptions = input<number[]>([10, 25, 50]);
  readonly changed = output<PagerChange>();

  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly items = computed(() => pagerItems(this.pageIndex(), this.pageCount()));
  readonly from = computed(() => (this.total() === 0 ? 0 : this.pageIndex() * this.pageSize() + 1));
  readonly to = computed(() => Math.min(this.total(), (this.pageIndex() + 1) * this.pageSize()));
  readonly isFirst = computed(() => this.pageIndex() === 0);
  readonly isLast = computed(() => this.pageIndex() >= this.pageCount() - 1);
  /** Nothing to navigate when everything fits on the smallest page size. */
  readonly visible = computed(() => this.total() > Math.min(...this.pageSizeOptions()));

  goTo(pageIndex: number): void {
    if (pageIndex < 0 || pageIndex >= this.pageCount() || pageIndex === this.pageIndex()) return;
    this.changed.emit({ pageIndex, pageSize: this.pageSize() });
  }

  setSize(pageSize: number): void {
    if (pageSize === this.pageSize()) return;
    // Keep the first visible row on screen when the page size changes.
    const pageIndex = Math.floor((this.pageIndex() * this.pageSize()) / pageSize);
    this.changed.emit({ pageIndex, pageSize });
  }
}
