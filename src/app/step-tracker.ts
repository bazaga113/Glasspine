import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Gate } from './gate';
import { type EventName, Progress } from './progress';

export const STEPS: { path: string; label: string; finishedBy: EventName }[] = [
  { path: '/invite', label: 'Set up account', finishedBy: 'first_login' },
  { path: '/welcome', label: 'First bill', finishedBy: 'bill_resolved' },
  { path: '/maintenance', label: 'Maintenance request', finishedBy: 'maintenance_submitted' },
];
interface Effort { seconds: number; starts: number }

export const IDLE_SECONDS = 60; // after this long without input, the clock pauses
const KEY = 'glasspine-steps';

function load(): Record<string, Effort> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

/** Time spent on each step, and how often someone starts it, until it is finished. Keeps totals only, not clicks or typing. */
@Injectable({ providedIn: 'root' })
export class StepTracker {
  private readonly progress = inject(Progress);
  private readonly gate = inject(Gate);
  private readonly router = inject(Router);
  private readonly path = signal(this.router.url.split(/[?#]/)[0]);
  private readonly visible = signal(!document.hidden);
  private readonly effort = signal(load());
  private idle = 0;

  /** The step on screen right now, if it still counts. Leaving the page or hiding the tab makes this null. */
  private readonly current = computed(() => {
    const step = STEPS.find((s) => s.path === this.path());
    return step && this.gate.open() && this.visible() && !this.progress.done(step.finishedBy) ? step.path : null;
  });

  readonly steps = computed(() => STEPS.map((s) => {
    const { seconds, starts } = this.effort()[s.path] ?? { seconds: 0, starts: 0 };
    const finished = this.progress.done(s.finishedBy);
    // Every start but the one that finished the step ended in a stop, as did a start that is no longer on screen.
    const stops = Math.max(0, starts - (finished || this.current() === s.path ? 1 : 0));
    return { label: s.label, seconds, starts, stops, finished };
  }));
  readonly started = computed(() => this.steps().some((s) => s.starts > 0));

  constructor() {
    const destroy = inject(DestroyRef);
    const nav = this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) this.path.set(e.urlAfterRedirects.split(/[?#]/)[0]);
    });
    const onVisibility = () => this.visible.set(!document.hidden);
    const onInput = () => { this.idle = 0; };
    const inputs = ['pointerdown', 'pointermove', 'keydown', 'scroll'];
    document.addEventListener('visibilitychange', onVisibility);
    inputs.forEach((i) => document.addEventListener(i, onInput, { passive: true, capture: true }));
    const clock = setInterval(() => {
      const path = this.current();
      if (path && this.idle++ < IDLE_SECONDS) this.add(path, 1, 0);
    }, 1000);

    effect(() => {
      const path = this.current();
      if (path) untracked(() => { this.idle = 0; this.add(path, 0, 1); });
    });
    effect(() => {
      const json = JSON.stringify(this.effort());
      try { localStorage.setItem(KEY, json); } catch { /* private mode: keep in memory */ }
    });
    destroy.onDestroy(() => {
      nav.unsubscribe();
      clearInterval(clock);
      document.removeEventListener('visibilitychange', onVisibility);
      inputs.forEach((i) => document.removeEventListener(i, onInput, { capture: true }));
    });
  }

  reset() { this.effort.set({}); }

  private add(path: string, seconds: number, starts: number) {
    this.effort.update((all) => {
      const e = all[path] ?? { seconds: 0, starts: 0 };
      return { ...all, [path]: { seconds: e.seconds + seconds, starts: e.starts + starts } };
    });
  }
}
