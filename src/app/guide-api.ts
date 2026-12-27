import { Injectable } from '@angular/core';
import type { Answer, Reply, Triage } from '../shared/guide';

@Injectable({ providedIn: 'root' })
export class GuideApi {
  ask(text: string) { return this.post<Answer>('/api/ask', text); }
  triage(text: string) { return this.post<Triage>('/api/triage', text); }

  private async post<T>(url: string, text: string): Promise<Reply<T>> {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
        signal: AbortSignal.timeout(100_000),
      });
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } catch {
      return { source: 'unavailable', result: null, note: 'The Guide server is not responding. Start both with npm start.' };
    }
  }
}
