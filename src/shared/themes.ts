import { THEMES, type Theme } from './guide';

// Simulated: a month of questions to Guide. Themes and outcomes only, never residents' wording.
export interface ThemeCount { theme: Theme; asked: number; unsettled: number; askedAgain: number }
export interface GuideQuestion { theme: Theme; settled: boolean }

export const HISTORY: ThemeCount[] = [
  { theme: 'fees', asked: 412, unsettled: 185, askedAgain: 41 },
  { theme: 'rent', asked: 365, unsettled: 15, askedAgain: 113 },
  { theme: 'leaks', asked: 298, unsettled: 12, askedAgain: 30 },
  { theme: 'repairs', asked: 240, unsettled: 14, askedAgain: 26 },
  { theme: 'rules', asked: 204, unsettled: 57, askedAgain: 12 },
  { theme: 'utilities', asked: 176, unsettled: 9, askedAgain: 46 },
  { theme: 'deposit', asked: 151, unsettled: 5, askedAgain: 14 },
  { theme: 'other', asked: 96, unsettled: 12, askedAgain: 6 },
  { theme: 'safety', asked: 18, unsettled: 0, askedAgain: 0 },
];
export const MIN_ASKED = 50;
export const PROBLEM_RATE = 0.25;

const FIX: Partial<Record<Theme, string>> = {
  fees: 'Link every fee on the bill to its lease clause, and flag any fee without one to the manager before the bill goes out.',
  rent: 'Show the partial-month calculation on the first bill.',
  rules: 'Ask managers to fill in guest and pet rules during setup wherever the lease is silent.',
  utilities: 'List what is and isn’t included beside the charge.',
};

/** Adds this demo's questions to the history, then ranks themes by how many questions stayed unresolved. */
export function rankThemes(history: ThemeCount[], demo: GuideQuestion[]) {
  const counts = new Map(THEMES.map((t) => [t.id, { asked: 0, unsettled: 0, askedAgain: 0 }]));
  for (const h of history) Object.assign(counts.get(h.theme)!, { asked: h.asked, unsettled: h.unsettled, askedAgain: h.askedAgain });
  const seen = new Set<Theme>();
  for (const q of demo) {
    const c = counts.get(q.theme);
    if (!c) continue;
    c.asked++;
    // Each question is counted once: not settled, or settled but asked again.
    if (!q.settled) c.unsettled++;
    else if (seen.has(q.theme)) c.askedAgain++;
    seen.add(q.theme);
  }
  return THEMES.map(({ id, label }) => {
    const c = counts.get(id)!;
    const unresolved = c.unsettled + c.askedAgain;
    const rate = c.asked ? unresolved / c.asked : 0;
    const flagged = c.asked >= MIN_ASKED && rate >= PROBLEM_RATE;
    return {
      theme: id, label, ...c, unresolved, rate, flagged,
      cause: c.unsettled >= c.askedAgain ? 'The lease doesn’t settle it' : 'The answer isn’t sticking',
      fix: flagged ? (FIX[id] ?? 'Review a sample of these questions to find the source.') : null,
    };
  }).filter((t) => t.asked > 0).sort((a, b) => b.unresolved - a.unresolved);
}
