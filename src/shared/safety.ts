import type { Lang } from './guide.ts';

export interface SafetyHit { hazard: string; steps: string[] }

// Checked before any model call, in both languages whatever the page is set to.
// Deliberately over-cautious: a false alarm costs a phone call, a missed one can
// cost a life. "No gas smell" will still match. Accents are removed before matching.
const RULES: { patterns: RegExp[]; en: SafetyHit; es: SafetyHit }[] = [
  {
    patterns: [
      /\bgas\b.{0,30}\b(smell|leak|odou?r)|\b(smell|leak|odou?r)\w*\b.{0,30}\bgas\b|rotten eggs?/i,
      /\b(huel\w*|ol(or|er|ia)|fuga|escape|escapa\w*)\b.{0,30}\bgas\b|\bgas\b.{0,30}\b(huel\w*|olor|fuga|escap\w*)\b|huevos? podridos?/i,
    ],
    en: { hazard: 'Possible gas leak', steps: ['Leave the unit now. Do not use switches or flames.', 'Call 911 once you are outside.'] },
    es: { hazard: 'Posible fuga de gas', steps: ['Salga de la vivienda ahora. No use interruptores ni llamas.', 'Llame al 911 cuando esté afuera.'] },
  },
  {
    patterns: [
      /\b(on fire|flames?|smoking|sparks?|sparking|burning smell)\b|\bsmoke\b(?! (detector|alarm))|\bfire\b(?! (extinguisher|escape|door|alarm))/i,
      /\bincendi(o|a|os|ando|andose)\b(?<!(alarma|extintor|salida|puerta) (de|contra) incendios?)|(?<!(detector|alarma|sensor) de )\bhumo\b|\b(fuego|en llamas|hay llamas|chisp\w*|quemando(se)?|(olor|huele) a quemado)\b/i,
    ],
    en: { hazard: 'Possible fire or electrical hazard', steps: ['Leave the unit now if there is smoke or flame.', 'Call 911.'] },
    es: { hazard: 'Posible incendio o peligro eléctrico', steps: ['Salga de la vivienda ahora si hay humo o llamas.', 'Llame al 911.'] },
  },
  {
    patterns: [/carbon monoxide|\bco (alarm|detector)\b/i, /\bmonoxido\b|\b(alarma|detector) de co\b/i],
    en: { hazard: 'Possible carbon monoxide', steps: ['Get everyone into fresh air now.', 'Call 911.'] },
    es: { hazard: 'Posible monóxido de carbono', steps: ['Lleve a todos al aire libre ahora.', 'Llame al 911.'] },
  },
  {
    patterns: [
      /\bflood(ed|ing|s)?\b|\bburst\b|water (is )?(pouring|gushing)|\bsewage\b/i,
      /\binund\w*|\brevent\w*|\btuberia rota\b|\ba chorros\b|\baguas? (negras?|residual(es)?)\b/i,
    ],
    en: { hazard: 'Active flooding or sewage', steps: ['Shut off the water valve if you can reach it safely.', 'Keep away from outlets and wet appliances.'] },
    es: { hazard: 'Inundación activa o aguas negras', steps: ['Cierre la llave de paso del agua si puede llegar a ella sin peligro.', 'Aléjese de los enchufes y de los aparatos mojados.'] },
  },
];

export function checkSafety(text: string, lang: Lang = 'en'): SafetyHit | null {
  const plain = text.normalize('NFD').replace(/\p{M}/gu, '');
  return RULES.find((r) => r.patterns.some((p) => p.test(plain)))?.[lang] ?? null;
}
