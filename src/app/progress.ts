import { Injectable, computed, effect, signal } from '@angular/core';

export type EventName =
  | 'first_login' | 'charge_explained' | 'still_unsure' | 'bill_resolved' | 'problem_assessed' | 'maintenance_submitted' | 'feedback_sent';
export interface AppEvent { name: EventName; day: number; detail: string }

export const ACTIVE_WINDOW_DAYS = 21;
const REAL_TASKS: EventName[] = ['bill_resolved', 'maintenance_submitted'];
const KEY = 'glasspine-events';

/** Coarse on purpose: enough to spot a broken login, not to identify anyone. */
export function deviceType(userAgent: string): string {
  return /iPhone|iPad/.test(userAgent) ? 'iPhone or iPad' : /Android/.test(userAgent) ? 'Android' : 'Computer';
}

function load(): AppEvent[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

/** Records what this demo resident does, and whether that makes them "active". */
@Injectable({ providedIn: 'root' })
export class Progress {
  readonly events = signal<AppEvent[]>(load());
  readonly tasksDone = computed(() => {
    const inWindow = this.events().filter((e) => e.day <= ACTIVE_WINDOW_DAYS);
    return REAL_TASKS.filter((t) => inWindow.some((e) => e.name === t));
  });
  readonly active = computed(() => this.tasksDone().length >= 2);

  constructor() {
    effect(() => {
      const json = JSON.stringify(this.events());
      try { localStorage.setItem(KEY, json); } catch { /* private mode: keep in memory */ }
    });
  }

  done(name: EventName) { return this.events().some((e) => e.name === name); }
  track(name: EventName, day: number, detail = '') { this.events.update((all) => [...all, { name, day, detail }]); }
  reset() { this.events.set([]); }
}
