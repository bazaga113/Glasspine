// Invented demo data. Not a real lease, resident, or property. First names are placeholders.
import type { Lang } from './guide.ts';

export interface Clause { id: string; title: string; text: string }
export interface Charge { id: string; label: string; es: string; amount: number }

export const RESIDENT = { name: '{{ResidentName}}', unit: '4B', property: 'Glasspine Commons' };
export const MANAGER = '{{ManagerName}}';
export const SETUP_HELPER = '{{HelperName}}';
export const EMERGENCY_LINE = '402-555-0109';

// Signed March 14 (day 0); due 5 days later.
export const BILL_DUE = 'March 19';
export const BILL_DUE_ES = '19 de marzo';

export const LEASE: Clause[] = [
  { id: '3.1', title: 'Rent', text: 'Monthly rent is $1,860, due on the 1st. A partial month is prorated by the actual number of days in that month.' },
  { id: '3.2', title: 'Late rent', text: 'A $50 late fee applies to rent received after the 5th of the month.' },
  { id: '3.3', title: 'First bill', text: `The first bill is due 5 days after signing, on ${BILL_DUE}.` },
  { id: '4.1', title: 'Security deposit', text: 'A security deposit of $1,860 is due with the first bill. It is refundable at move-out, less itemized deductions.' },
  { id: '4.2', title: 'Move-in fee', text: 'A one-time, non-refundable $150 move-in fee covers administration and the elevator reservation.' },
  { id: '6.1', title: 'Utilities', text: 'A flat $65 per month covers water, sewer and trash. The resident arranges electricity and internet.' },
  { id: '9.1', title: 'Maintenance requests', text: 'Send non-emergency requests to management by email. Management responds to routine requests within 5 business days and urgent requests within 1 business day.' },
  { id: '9.2', title: 'Emergencies', text: `Call the 24-hour maintenance line at ${EMERGENCY_LINE} for fire, gas, active flooding, sewage backup, no heat when it is below 50°F outside, or loss of the only toilet.` },
  { id: '9.3', title: 'Leaks and damage', text: 'Report leaks within 24 hours. The resident pays for damage caused by misuse, not for normal wear.' },
  { id: '11.2', title: 'Guests', text: 'Guests may stay up to 14 consecutive days. Longer stays need written approval.' },
];

export const CHARGES: Charge[] = [
  { id: 'rent', label: 'Rent, March 14–31', es: 'Renta, 14–31 de marzo', amount: 1080 },
  { id: 'deposit', label: 'Security deposit', es: 'Depósito de seguridad', amount: 1860 },
  { id: 'movein', label: 'Move-in fee', es: 'Cargo de mudanza', amount: 150 },
  { id: 'utilities', label: 'Utilities', es: 'Servicios', amount: 65 },
  { id: 'locker', label: 'Package locker', es: 'Casillero de paquetes', amount: 12 }, // Deliberately absent from the lease.
];

export const EXAMPLE_PROBLEM =
  'There is a slow drip under my kitchen sink. I put a bowl under it and it fills up about once a day.';
export const EXAMPLE_PROBLEM_ES =
  'Hay un goteo lento debajo del fregadero de la cocina. Puse un recipiente debajo y se llena más o menos una vez al día.';

export const questionFor = (c: Charge, lang: Lang = 'en') => {
  const amount = `$${c.amount.toLocaleString('en-US')}`;
  return lang === 'es' ? `¿Para qué es el cargo «${c.es}» de ${amount}?` : `What is the "${c.label}" charge of ${amount} for?`;
};
