import { Injectable, signal } from '@angular/core';

// A courtesy screen, not security: this check runs in the browser and the repo is public.
const PASSWORD_SHA256 = '1d64b29c05be0a4d24ee98a7860a53046a6f5123bc73fd181b0a0f2b9823ddb0';
const KEY = 'glasspine-unlocked';

@Injectable({ providedIn: 'root' })
export class Gate {
  readonly open = signal(sessionStorage.getItem(KEY) === 'yes');

  /** Ignores case and surrounding spaces. Stays open until the tab closes. */
  async tryPassword(entry: string): Promise<boolean> {
    const bytes = new TextEncoder().encode(entry.trim().toLowerCase());
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const ok = [...digest].map((b) => b.toString(16).padStart(2, '0')).join('') === PASSWORD_SHA256;
    if (ok) {
      sessionStorage.setItem(KEY, 'yes');
      this.open.set(true);
    }
    return ok;
  }
}
