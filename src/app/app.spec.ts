import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Triage } from '../shared/guide';
import { CHARGES, questionFor } from '../shared/lease';
import { App } from './app';
import { routes } from './app.routes';
import { Gate } from './gate';
import { GuideApi } from './guide-api';
import { Language } from './language';
import { Progress } from './progress';
import { IDLE_SECONDS, StepTracker } from './step-tracker';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it.each([['/', 'invite leads'], ['/welcome', 'Once engaged'], ['/maintenance', 'Repeat engagement'], ['/insights', 'Is it working']])('renders %s', async (url, heading) => {
    const harness = await RouterTestingHarness.create(url);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(heading);
  });

  it('shows the due date on the invite', async () => {
    const harness = await RouterTestingHarness.create('/invite');
    expect(harness.routeNativeElement?.textContent).toMatch(/due March 19/i);
  });

  it('lets a resident ask the manager, then pay, as one task', async () => {
    const harness = await RouterTestingHarness.create('/welcome');
    const page = harness.routeNativeElement!;
    const click = async (text: string) => {
      [...page.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!.click();
      await harness.fixture.whenStable();
    };
    await click('I still have questions');
    expect(page.querySelector<HTMLTextAreaElement>('#help')?.value).toContain('Hi {{ManagerName}}');
    await click('Send to {{ManagerName}}');
    expect(page.textContent).toContain('Sent*');
    expect(page.querySelector('.done')).toBeNull();
    expect(page.textContent).toContain('I still have questions');
    await click('Pay $3,167');
    expect(page.textContent).toContain('Paid* $3,167');
    expect(TestBed.inject(Progress).events().map((e) => e.detail)).toEqual(['without asking Guide', 'asked manager', 'paid']);
    expect(TestBed.inject(Progress).tasksDone()).toEqual(['bill_resolved']);
  });

  it.each([['/invite', 'necesitan'], ['/welcome', 'confianza'], ['/maintenance', 'valorarla']])('switches %s to Spanish and back', async (url, heading) => {
    const harness = await RouterTestingHarness.create(url);
    const h1 = () => harness.routeNativeElement!.querySelector('h1')!.textContent;
    const language = TestBed.inject(Language);
    language.toggle();
    await harness.fixture.whenStable();
    expect(h1()).toContain(heading);
    expect(document.documentElement.lang).toBe('es');
    language.toggle();
    await harness.fixture.whenStable();
    expect(h1()).not.toContain(heading);
  });

  it('counts time and stops on a step until it is finished', async () => {
    vi.useFakeTimers();
    try {
      sessionStorage.setItem('glasspine-unlocked', 'yes');
      const router = TestBed.inject(Router);
      const tracker = TestBed.inject(StepTracker);
      const go = async (url: string) => { await router.navigateByUrl(url); TestBed.tick(); };
      const bill = () => tracker.steps()[1];
      await go('/welcome');
      vi.advanceTimersByTime(5000);
      expect(bill()).toMatchObject({ seconds: 5, stops: 0, finished: false });
      await go('/insights');
      vi.advanceTimersByTime(9000);
      expect(bill()).toMatchObject({ seconds: 5, stops: 1 });
      await go('/welcome');
      vi.advanceTimersByTime((IDLE_SECONDS + 30) * 1000);
      expect(bill()).toMatchObject({ seconds: 5 + IDLE_SECONDS, stops: 1 });
      TestBed.inject(Progress).track('bill_resolved', 2, 'paid');
      TestBed.tick();
      await go('/insights');
      await go('/welcome');
      vi.advanceTimersByTime(5000);
      expect(bill()).toMatchObject({ seconds: 5 + IDLE_SECONDS, stops: 1, finished: true });
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([['feedback', 'feedback_sent', 0], ['repair', 'maintenance_submitted', 1]] as const)('sorts %s without asking the resident', async (kind, event, tasks) => {
    const result: Triage = { kind, urgency: 'routine', why: 'why', doNow: [], clauseIds: [], request: { title: 'x', details: 'y' } };
    vi.spyOn(TestBed.inject(GuideApi), 'triage').mockResolvedValue({ source: 'live', result });
    const harness = await RouterTestingHarness.create('/maintenance');
    const page = harness.routeNativeElement!;
    expect(page.querySelector('input[type=radio]')).toBeNull();
    page.querySelector<HTMLTextAreaElement>('#problem')!.value = 'anything';
    page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('Send '))!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Progress).events().map((e) => e.name)).toEqual(['problem_assessed', event]);
    expect(TestBed.inject(Progress).tasksDone()).toHaveLength(tasks);
  });

  it('answers without a server, and catches emergencies in both languages', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const api = TestBed.inject(GuideApi);
    expect((await api.ask(questionFor(CHARGES[0]))).source).toBe('sample');
    expect((await api.ask('Can I have a dog?')).source).toBe('unavailable');
    expect((await api.triage('My door squeaks')).result?.urgency).toBe('urgent');
    expect((await api.ask('I smell gas')).source).toBe('rule');
    expect((await api.triage('Huele a gas')).result?.urgency).toBe('emergency');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('shows emergency steps on the first bill page', async () => {
    vi.spyOn(TestBed.inject(GuideApi), 'ask').mockResolvedValue({ source: 'rule', result: { answer: 'Possible gas leak.', doNow: ['Leave the unit now.'], clauseIds: ['9.2'], covered: true, managerDraft: null } });
    const harness = await RouterTestingHarness.create('/welcome');
    const page = harness.routeNativeElement!;
    page.querySelector<HTMLInputElement>('#q')!.value = 'I smell gas';
    page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
    expect(page.querySelector('.urgency.emergency')?.textContent).toContain('Emergency: act now');
    expect(page.querySelector('.panel li')?.textContent).toContain('Leave the unit now.');
    expect(TestBed.inject(Progress).events().map((e) => e.detail)).toEqual(['rule, emergency']);
    [...page.querySelectorAll('button')].find((b) => b.textContent?.includes('I still have questions'))!.click();
    await harness.fixture.whenStable();
    expect(page.querySelector<HTMLTextAreaElement>('#help')?.value).not.toContain('gas');
  });

  it('stays locked until it is unlocked', async () => {
    const fixture = TestBed.createComponent(App);
    const gate = TestBed.inject(Gate);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('#password')).not.toBeNull();
    expect(page.querySelector('nav')).toBeNull();
    expect(await gate.tryPassword('')).toBe(false);
    expect(await gate.tryPassword('nope')).toBe(false);
    expect(gate.open()).toBe(false);
    sessionStorage.setItem('glasspine-unlocked', 'yes');
    gate.open.set(true);
    await fixture.whenStable();
    expect(page.querySelector('nav')).not.toBeNull();
  });

  it('counts a resident as active only after two different real tasks in 21 days', () => {
    const p = TestBed.inject(Progress);
    p.track('charge_explained', 2);
    p.track('bill_resolved', 2);
    p.track('bill_resolved', 3);
    p.track('maintenance_submitted', 22);
    expect(p.active()).toBe(false);
    p.track('maintenance_submitted', 11);
    expect(p.active()).toBe(true);
  });
});
