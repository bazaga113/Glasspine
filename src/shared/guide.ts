export type Urgency = 'emergency' | 'urgent' | 'routine';

/** live = model call, sample = prewritten, rule = fixed safety rule, unavailable = no answer */
export type Source = 'live' | 'sample' | 'rule' | 'unavailable';

export const THEMES = [
  { id: 'rent', label: 'Rent and partial months' },
  { id: 'fees', label: 'Fees and add-on charges' },
  { id: 'deposit', label: 'Security deposit' },
  { id: 'utilities', label: 'Utilities' },
  { id: 'rules', label: 'Guests, pets and lease rules' },
  { id: 'leaks', label: 'Leaks and plumbing' },
  { id: 'repairs', label: 'Other repairs' },
  { id: 'safety', label: 'Safety hazards' },
  { id: 'other', label: 'Something else' },
] as const;
export type Theme = (typeof THEMES)[number]['id'];

export interface Answer { theme: Theme; answer: string; clauseIds: string[]; covered: boolean; managerDraft: string | null }
export interface Triage {
  theme: Theme;
  urgency: Urgency;
  why: string;
  doNow: string[];
  clauseIds: string[];
  request: { title: string; details: string };
}
export interface Reply<T> { source: Source; result: T | null; note?: string }
