import { Injectable, inject } from '@angular/core';
import { askRule, cannedAnswer, cannedTriage, triageRule } from '../shared/canned';
import type { Answer, Reply, Triage } from '../shared/guide';
import { LIVE } from '../shared/live';
import { Language } from './language';

@Injectable({ providedIn: 'root' })
export class GuideApi {
  private readonly language = inject(Language);

  // Safety rules always run here first, so emergency steps never wait on a server.
  async ask(text: string): Promise<Reply<Answer>> {
    const lang = this.language.lang();
    if (!LIVE) return cannedAnswer(text, lang);
    return askRule(text, lang) ?? this.post<Answer>('/api/ask', text);
  }
  async triage(text: string): Promise<Reply<Triage>> {
    const lang = this.language.lang();
    if (!LIVE) return cannedTriage(text, lang);
    return triageRule(text, lang) ?? this.post<Triage>('/api/triage', text);
  }

  private async post<T>(url: string, text: string): Promise<Reply<T>> {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, lang: this.language.lang() }),
        signal: AbortSignal.timeout(100_000),
      });
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } catch {
      return { source: 'unavailable', result: null, note: this.language.t('The Guide server is not responding. Start both with npm start.', 'El servidor de Guide no responde. Inicie ambos con npm start.') };
    }
  }
}
