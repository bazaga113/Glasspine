import type { Answer, Triage } from '../src/shared/guide.ts';
import { CHARGES, EXAMPLE_PROBLEM, questionFor } from '../src/shared/lease.ts';

// Prewritten answers, used only for these exact inputs when no live call is possible.
const text: Record<string, Omit<Answer, 'covered'>> = {
  rent: { theme: 'rent', answer: 'This is your rent for the 18 days you live here in March: $1,860 ÷ 31 days × 18 days = $1,080. From April you pay the full $1,860.', clauseIds: ['3.1'], managerDraft: null },
  deposit: { theme: 'deposit', answer: 'This is your security deposit. It is refundable when you move out, less any itemized deductions.', clauseIds: ['4.1'], managerDraft: null },
  movein: { theme: 'fees', answer: 'This is a one-time fee for administration and reserving the elevator. It is not refundable, and you will not see it again.', clauseIds: ['4.2'], managerDraft: null },
  utilities: { theme: 'utilities', answer: 'This flat monthly charge covers water, sewer and trash. You set up electricity and internet yourself.', clauseIds: ['6.1'], managerDraft: null },
  locker: { theme: 'fees', answer: 'I can’t find a package locker charge in your lease, so I can’t confirm it. Ask Carlos, your property manager, what it is for.', clauseIds: [], managerDraft: 'Hi Carlos, my first bill has a $12 package locker charge that I can’t find in my lease. Could you tell me what it covers and whether it is optional? Thanks, Melissa (4B)' },
};
export const SAMPLE_ANSWERS = new Map<string, Answer>(
  CHARGES.map((c) => [questionFor(c), { ...text[c.id], covered: text[c.id].clauseIds.length > 0 }]),
);
export const SAMPLE_TRIAGE = new Map<string, Triage>([[EXAMPLE_PROBLEM, {
  theme: 'leaks',
  urgency: 'urgent',
  why: 'The leak is contained, so it is not active flooding. It can still damage the cabinet, and your lease asks you to report leaks within 24 hours.',
  doNow: ['Keep the bowl in place and empty it daily.', 'Move anything stored under the sink.', 'If the water speeds up, call the 24-hour line.'],
  clauseIds: ['9.1', '9.2', '9.3'],
  request: { title: 'Slow leak under kitchen sink', details: 'Slow drip under the kitchen sink, contained in a bowl that fills about once a day.' },
}]]);
