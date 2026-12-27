// Simulated results. They show how a decision would be made, not that the idea works.
export interface Arm { residents: number; activeByDay: number[] } // cumulative active residents
export interface Scenario {
  id: string; label: string; control: Arm; guided: Arm;
  missedEmergencyRate: number; // share of true emergencies Guide rated lower
  managerContactChange: number; // guided vs control, relative
}
export const DAYS = [0, 3, 7, 10, 14, 17, 21];
export const TARGET_LIFT = 0.03;
export const MAX_MISSED = 0.01;
export const MAX_CONTACT_INCREASE = 0.1;
// Homes in one building resemble each other, so the sample is worth less than its size.
export const DESIGN_EFFECT = 1.8;

const control: Arm = { residents: 2400, activeByDay: [0, 120, 312, 432, 576, 660, 744] };
export const SCENARIOS: Scenario[] = [
  { id: 'works', label: 'It works', control, guided: { residents: 2400, activeByDay: [0, 192, 456, 612, 768, 864, 936] }, missedEmergencyRate: 0.004, managerContactChange: -0.06 },
  { id: 'flat', label: 'No clear effect', control, guided: { residents: 2400, activeByDay: [0, 168, 348, 468, 600, 684, 768] }, missedEmergencyRate: 0.004, managerContactChange: 0.02 },
  { id: 'unsafe', label: 'Works, but unsafe', control, guided: { residents: 2400, activeByDay: [0, 192, 456, 612, 768, 864, 936] }, missedEmergencyRate: 0.021, managerContactChange: 0.04 },
];

export const rate = (a: Arm, i = a.activeByDay.length - 1) => a.activeByDay[i] / a.residents;

export function evaluate(s: Scenario) {
  const c = rate(s.control), g = rate(s.guided), lift = g - c;
  const se = Math.sqrt(DESIGN_EFFECT * ((c * (1 - c)) / s.control.residents + (g * (1 - g)) / s.guided.residents));
  const low = lift - 1.96 * se, high = lift + 1.96 * se;
  const safe = s.missedEmergencyRate <= MAX_MISSED && s.managerContactChange <= MAX_CONTACT_INCREASE;
  const decision: 'stop' | 'expand' | 'hold' = !safe ? 'stop' : low >= TARGET_LIFT ? 'expand' : 'hold';
  return { control: c, guided: g, lift, low, high, safe, decision };
}
