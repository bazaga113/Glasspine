import { HISTORY, rankThemes } from './themes';
import { CHARGES, LEASE } from './lease';
import { checkSafety } from './safety';
import { SCENARIOS, evaluate } from './experiment';
import { BY_AGE, BY_DEVICE, EVERYONE, canShow, compare, sum } from './funnel';

describe('safety rules', () => {
  it.each(['I smell gas in the kitchen', 'gas leak by the stove', 'The outlet is sparking', 'there is smoke in the hall',
    'my carbon monoxide alarm went off', 'the bathroom is flooding', 'a pipe burst', 'something smells like rotten eggs'])(
    'escalates: %s', (t) => expect(checkSafety(t)).not.toBeNull());
  it.each(['slow drip under the sink', 'smoke detector chirps once a minute', 'the gas stove burner will not light', 'fire extinguisher is missing'])(
    'leaves to Guide: %s', (t) => expect(checkSafety(t)).toBeNull());
});

describe('decision rule', () => {
  it('expands, holds, and stops', () =>
    expect(SCENARIOS.map((s) => evaluate(s).decision)).toEqual(['expand', 'hold', 'stop']));
});

describe('demo lease', () => {
  it('prorates rent by actual days', () => expect(CHARGES[0].amount).toBe((1860 / 31) * 18));
  it('does not mention the package locker', () => expect(JSON.stringify(LEASE)).not.toMatch(/locker/i));
});

describe('funnel', () => {
  const all = EVERYONE.groups[0].counts;
  it('adds up across every split and matches the experiment', () => {
    expect(sum(BY_AGE.groups)).toEqual(all);
    expect(sum(BY_DEVICE.groups).slice(1)).toEqual(all.slice(2));
    const { residents, activeByDay } = SCENARIOS[0].control;
    expect([all[0], all[4]]).toEqual([residents, activeByDay.at(-1)]);
  });
  it('finds the step where each group falls behind', () => {
    expect(compare(BY_AGE).map((g) => g.stage)).toEqual(['First real task', null, 'First login', 'First login', null]);
    expect(compare(BY_DEVICE).map((g) => g.stage)).toEqual([null, 'First login', null]);
  });
  it('hides a split that contains a small group', () => {
    expect(canShow(BY_AGE)).toBe(true);
    expect(canShow({ ...BY_AGE, groups: [{ label: 'x', counts: [49, 40, 30, 20, 10], medianDays: 1 }] })).toBe(false);
  });
});

describe('question themes', () => {
  it('ranks unresolved themes and suggests fixes only for repeat problems', () => {
    const flagged = rankThemes(HISTORY, []).filter((t) => t.flagged);
    expect(flagged.map((t) => t.theme)).toEqual(['fees', 'rent', 'rules', 'utilities']);
    expect(flagged.every((t) => t.fix)).toBe(true);
  });
  it('counts each demo question once, including repeats', () => {
    const [fees] = rankThemes([], [{ theme: 'fees', settled: true }, { theme: 'fees', settled: true }, { theme: 'fees', settled: false }]);
    expect(fees).toMatchObject({ asked: 3, askedAgain: 1, unsettled: 1, flagged: false });
  });
});
