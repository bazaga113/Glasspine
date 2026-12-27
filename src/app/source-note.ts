import { Component, computed, input } from '@angular/core';
import type { Source } from '../shared/guide';
import { LEASE } from '../shared/lease';

/** Says where an answer came from and shows the lease text behind it. */
@Component({
  selector: 'app-source-note',
  template: `
    @for (c of clauses(); track c.id) {
      <blockquote><strong>Lease {{ c.id }}, {{ c.title }}.</strong> {{ c.text }}</blockquote>
    }
    <p class="source" [class.warn]="source() === 'sample'">{{ label() }} {{ source() === 'sample' ? note() : '' }}</p>
  `,
})
export class SourceNote {
  readonly source = input.required<Source>();
  readonly clauseIds = input<string[]>([]);
  readonly note = input<string | undefined>('');
  protected readonly clauses = computed(() => LEASE.filter((c) => this.clauseIds().includes(c.id)));
  protected readonly label = computed(() => ({
    live: 'Live answer from Claude.',
    sample: 'Sample answer, not live AI.',
    rule: 'Fixed safety rule, not AI.',
    unavailable: '',
  })[this.source()]);
}
