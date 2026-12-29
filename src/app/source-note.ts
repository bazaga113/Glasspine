import { Component, computed, inject, input } from '@angular/core';
import type { Source } from '../shared/guide';
import { LEASE } from '../shared/lease';
import { Language } from './language';

/** Says where an answer came from and shows the lease text behind it. */
@Component({
  selector: 'app-source-note',
  template: `
    @for (c of clauses(); track c.id) {
      <blockquote lang="en"><strong>Lease {{ c.id }}, {{ c.title }}.</strong> {{ c.text }}</blockquote>
    }
    @if (clauses().length && lang() === 'es') { <p class="source">Texto original de su contrato, en inglés.</p> }
    <p class="source" [class.warn]="source() === 'sample'">{{ label() }} {{ source() === 'sample' ? note() : '' }}</p>
  `,
})
export class SourceNote {
  protected readonly lang = inject(Language).lang;
  private readonly t = inject(Language).t;
  readonly source = input.required<Source>();
  readonly clauseIds = input<string[]>([]);
  readonly note = input<string | undefined>('');
  protected readonly clauses = computed(() => LEASE.filter((c) => this.clauseIds().includes(c.id)));
  protected readonly label = computed(() => ({
    live: this.t('Live answer from Claude.', 'Respuesta en vivo de Claude.'),
    sample: this.t('Sample answer, not live AI.', 'Respuesta de ejemplo, no es IA en vivo.'),
    rule: this.t('Fixed safety rule, not AI.', 'Regla de seguridad fija, no es IA.'),
    unavailable: '',
  })[this.source()]);
}
