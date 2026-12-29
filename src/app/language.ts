import { Injectable, effect, signal } from '@angular/core';
import type { Lang } from '../shared/guide';

const KEY = 'glasspine-lang';

/** English or Spanish for the resident pages. Both versions sit side by side in the templates. */
@Injectable({ providedIn: 'root' })
export class Language {
  readonly lang = signal<Lang>(localStorage.getItem(KEY) === 'es' ? 'es' : 'en');
  readonly t = (en: string, es: string) => (this.lang() === 'es' ? es : en);

  constructor() {
    effect(() => { document.documentElement.lang = this.lang(); });
  }

  toggle() {
    this.lang.update((l) => (l === 'es' ? 'en' : 'es'));
    localStorage.setItem(KEY, this.lang());
  }
}
