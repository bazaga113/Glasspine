export interface SafetyHit { hazard: string; steps: string[] }

// Checked before any model call. Deliberately over-cautious: a false alarm costs
// a phone call, a missed one can cost a life. "No gas smell" will still match.
const RULES: { hazard: string; pattern: RegExp; steps: string[] }[] = [
  {
    hazard: 'Possible gas leak',
    pattern: /\bgas\b.{0,30}\b(smell|leak|odou?r)|\b(smell|leak|odou?r)\w*\b.{0,30}\bgas\b|rotten eggs?/i,
    steps: ['Leave the unit now. Do not use switches or flames.', 'Call 911 once you are outside.'],
  },
  {
    hazard: 'Possible fire or electrical hazard',
    pattern: /\b(on fire|flames?|smoking|sparks?|sparking|burning smell)\b|\bsmoke\b(?! (detector|alarm))|\bfire\b(?! (extinguisher|escape|door|alarm))/i,
    steps: ['Leave the unit now if there is smoke or flame.', 'Call 911.'],
  },
  {
    hazard: 'Possible carbon monoxide',
    pattern: /carbon monoxide|\bco (alarm|detector)\b/i,
    steps: ['Get everyone into fresh air now.', 'Call 911.'],
  },
  {
    hazard: 'Active flooding or sewage',
    pattern: /\bflood(ed|ing|s)?\b|\bburst\b|water (is )?(pouring|gushing)|\bsewage\b/i,
    steps: ['Shut off the water valve if you can reach it safely.', 'Keep away from outlets and wet appliances.'],
  },
];

export function checkSafety(text: string): SafetyHit | null {
  const hit = RULES.find((r) => r.pattern.test(text));
  return hit ? { hazard: hit.hazard, steps: hit.steps } : null;
}
