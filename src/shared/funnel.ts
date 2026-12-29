// Simulated: the current experience, for the same 2,400 residents as the experiment's comparison group.
export interface Group { label: string; counts: number[]; medianDays: number }
export interface Split { stages: string[]; groups: Group[] }

export const MIN_GROUP = 50; // smaller groups are never shown on their own
export const LAG = 0.05; // how far below everyone a step must be before we flag it

const LOGIN = 'First login', TASK = 'First real task', ACTIVE = 'Active';

export const EVERYONE: Split = {
  stages: ['Signed lease', 'Invited', LOGIN, TASK, ACTIVE],
  groups: [{ label: 'Everyone', counts: [2400, 2208, 1464, 1032, 744], medianDays: 5 }],
};
export const BY_AGE: Split = {
  stages: EVERYONE.stages,
  groups: [
    { label: '18–27', counts: [720, 664, 510, 318, 206], medianDays: 3 },
    { label: '28–44', counts: [700, 644, 470, 355, 268], medianDays: 4 },
    { label: '45–64', counts: [516, 475, 276, 200, 153], medianDays: 7 },
    { label: '65+', counts: [264, 241, 78, 62, 44], medianDays: 11 },
    { label: 'Not given', counts: [200, 184, 130, 97, 73], medianDays: 5 },
  ],
};
// A device is unknown until someone opens the invite, so this split starts there.
export const BY_DEVICE: Split = {
  stages: ['Opened invite', LOGIN, TASK, ACTIVE],
  groups: [
    { label: 'iPhone', counts: [860, 774, 553, 401], medianDays: 4 },
    { label: 'Android', counts: [700, 474, 325, 232], medianDays: 8 },
    { label: 'Computer', counts: [240, 216, 154, 111], medianDays: 5 },
  ],
};

/** Everyone who started the step, finished or not. Leaving out those who gave up would hide the worst steps. */
export const EFFORT: { step: string; medianMinutes: number; meanStops: number; suggests: string }[] = [
  { step: LOGIN, medianMinutes: 4, meanStops: 2.1, suggests: 'Trying but getting stuck. Check for sign-in errors.' },
  { step: TASK, medianMinutes: 7, meanStops: 1.4, suggests: 'Slow and unsure. Explain the bill where they are.' },
  { step: 'Second real task', medianMinutes: 2, meanStops: 0.3, suggests: 'Easy once there. They need a reason to come back.' },
];

/** The test follows from the step where people stop, never from who they are. */
export const TEST_FOR: Record<string, string> = {
  Invited: 'send the invite automatically at signing',
  [LOGIN]: 'check for login errors, then try a simpler sign-in and help by phone',
  [TASK]: 'open on something they need now, like the first bill',
  [ACTIVE]: 'send a reminder tied to their next real need',
};

export const sum = (groups: Group[]) => groups[0].counts.map((_, i) => groups.reduce((t, g) => t + g.counts[i], 0));
/** Share of people at each step who reach the next one. */
export const steps = (counts: number[]) => counts.slice(1).map((n, i) => n / counts[i]);

/** Safe to show if every group is big enough. Hiding one group alone would let readers subtract to find it. */
export const canShow = (s: Split) => s.groups.every((g) => g.counts[0] >= MIN_GROUP);

export function compare(s: Split) {
  const overall = steps(sum(s.groups));
  return s.groups.map((g) => {
    const rates = steps(g.counts);
    const gaps = rates.map((r, i) => r - overall[i]);
    const worst = gaps.indexOf(Math.min(...gaps));
    const lags = gaps[worst] <= -LAG;
    return { ...g, rates, gaps, worst: lags ? worst : -1, stage: lags ? s.stages[worst + 1] : null };
  });
}
