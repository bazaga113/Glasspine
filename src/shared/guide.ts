export type Urgency = 'emergency' | 'urgent' | 'routine';

/** live = model call, sample = prewritten, rule = fixed safety rule, unavailable = no answer */
export type Source = 'live' | 'sample' | 'rule' | 'unavailable';

export interface Answer { answer: string; clauseIds: string[]; covered: boolean; managerDraft: string | null }
export interface Triage {
  urgency: Urgency;
  why: string;
  doNow: string[];
  clauseIds: string[];
  request: { title: string; details: string };
}
export interface Reply<T> { source: Source; result: T | null; note?: string }
