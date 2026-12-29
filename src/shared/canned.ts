import type { Answer, Lang, Reply, Triage } from './guide.ts';
import { CHARGES, EMERGENCY_LINE, questionFor } from './lease.ts';
import { checkSafety } from './safety.ts';

// Prewritten answers and fixed safety rules. They run in the browser, so the site needs no server.
const clauses: Record<string, string[]> = { rent: ['3.1'], deposit: ['4.1'], movein: ['4.2'], utilities: ['6.1'], locker: [] };
const text: Record<Lang, Record<string, string>> = {
  en: {
    rent: 'This is your rent for the 18 days you live here in March: $1,860 ÷ 31 days × 18 days = $1,080. From April you pay the full $1,860.',
    deposit: 'This is your security deposit. It is refundable when you move out, less any itemized deductions.',
    movein: 'This is a one-time fee for administration and reserving the elevator. It is not refundable, and you will not see it again.',
    utilities: 'This flat monthly charge covers water, sewer and trash. You set up electricity and internet yourself.',
    locker: 'I can’t find a package locker charge in your lease, so I can’t confirm it. Ask {{ManagerName}}, your property manager, what it is for.',
  },
  es: {
    rent: 'Es su renta por los 18 días que vive aquí en marzo: $1,860 ÷ 31 días × 18 días = $1,080. A partir de abril paga los $1,860 completos.',
    deposit: 'Es su depósito de seguridad. Se le devuelve cuando se mude, menos las deducciones detalladas que correspondan.',
    movein: 'Es un cargo único por administración y por reservar el elevador. No es reembolsable y no volverá a aparecer.',
    utilities: 'Este cargo fijo mensual cubre agua, alcantarillado y basura. Usted contrata la electricidad y el internet por su cuenta.',
    locker: 'No encuentro un cargo por casillero de paquetes en su contrato, así que no puedo confirmarlo. Pregunte a {{ManagerName}}, de la administración, para qué es.',
  },
};
const lockerDraft: Record<Lang, string> = {
  en: 'Hi {{ManagerName}}, my first bill has a $12 package locker charge that I can’t find in my lease. Could you tell me what it covers and whether it is optional? Thanks, {{ResidentName}} (4B)',
  es: 'Hola, {{ManagerName}}. Mi primera factura tiene un cargo de $12 por casillero de paquetes que no encuentro en mi contrato. ¿Me puede decir qué cubre y si es opcional? Gracias, {{ResidentName}} (4B)',
};
const triage: Record<Lang, Triage> = {
  en: {
    kind: 'repair',
    urgency: 'urgent',
    why: 'The leak is contained, so it is not active flooding. It can still damage the cabinet, and your lease asks you to report leaks within 24 hours.',
    doNow: ['Keep the bowl in place and empty it daily.', 'Move anything stored under the sink.', 'If the water speeds up, call the 24-hour maintenance line.'],
    clauseIds: ['9.1', '9.2', '9.3'],
    request: { title: 'Slow leak under kitchen sink', details: 'Slow drip under the kitchen sink, contained in a bowl that fills about once a day.' },
  },
  es: {
    kind: 'repair',
    urgency: 'urgent',
    why: 'La fuga está contenida, así que no es una inundación activa. Aun así puede dañar el gabinete, y su contrato le pide reportar las fugas en un plazo de 24 horas.',
    doNow: ['Deje el recipiente en su lugar y vacíelo todos los días.', 'Saque lo que tenga guardado debajo del fregadero.', 'Si el agua sale más rápido, llame a la línea de mantenimiento de 24 horas.'],
    clauseIds: ['9.1', '9.2', '9.3'],
    request: { title: 'Fuga lenta debajo del fregadero de la cocina', details: 'Goteo lento debajo del fregadero de la cocina, contenido en un recipiente que se llena más o menos una vez al día.' },
  },
};

/** The question may be in either language; the answer comes back in the one asked for. */
function sampleAnswer(question: string, lang: Lang): Answer | undefined {
  const c = CHARGES.find((x) => question === questionFor(x, 'en') || question === questionFor(x, 'es'));
  return c && { answer: text[lang][c.id], clauseIds: clauses[c.id], covered: clauses[c.id].length > 0, managerDraft: c.id === 'locker' ? lockerDraft[lang] : null };
}
/** Fixed rules, run before anything else on every page that takes a message. */
function emergency(text: string, lang: Lang) {
  const hit = checkSafety(text, lang);
  if (!hit) return null;
  return {
    hazard: hit.hazard,
    why: `${hit.hazard}. ${lang === 'es' ? 'Lo detectó una regla de seguridad fija, sin esperar a la IA.' : 'This was caught by a fixed safety rule, without waiting for AI.'}`,
    doNow: [...hit.steps, `${lang === 'es' ? 'Después llame a la línea de mantenimiento de 24 horas' : 'Then call the 24-hour maintenance line'}: ${EMERGENCY_LINE}.`],
    clauseIds: ['9.2'],
  };
}

/** Set only when a safety rule catches an emergency. */
export function askRule(text: string, lang: Lang): Reply<Answer> | null {
  const hit = emergency(text, lang);
  return hit && { source: 'rule', result: { answer: hit.why, doNow: hit.doNow, clauseIds: hit.clauseIds, covered: true, managerDraft: null } };
}
export function triageRule(text: string, lang: Lang): Reply<Triage> | null {
  const hit = emergency(text, lang);
  if (!hit) return null;
  const { hazard, ...advice } = hit;
  return { source: 'rule', result: { kind: 'repair', urgency: 'emergency', ...advice, request: { title: hazard, details: text } } };
}

export function cannedAnswer(text: string, lang: Lang): Reply<Answer> {
  const result = sampleAnswer(text, lang) ?? null;
  return askRule(text, lang) ?? {
    source: result ? 'sample' : 'unavailable', result, note: lang === 'es'
      ? 'Todavía no está conectada a Claude. Elija Explicar junto a un cargo para ver una respuesta preparada.'
      : 'Not connected to Claude yet. Choose Explain beside a charge to see a prepared answer.',
  };
}
/** The same example whatever the message says, unless a safety rule catches an emergency. */
export function cannedTriage(text: string, lang: Lang): Reply<Triage> {
  return triageRule(text, lang) ?? {
    source: 'sample', result: triage[lang], note: lang === 'es'
      ? 'Todos los mensajes reciben este mismo ejemplo hasta que se conecte a Claude.'
      : 'Every message gets this same example until Claude is connected.',
  };
}
