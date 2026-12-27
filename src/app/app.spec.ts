import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { Gate } from './gate';
import { Progress } from './progress';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it.each([['/', 'invite leads'], ['/welcome', 'first bill'], ['/maintenance', 'Something wrong'], ['/insights', 'Is it working']])('renders %s', async (url, heading) => {
    const harness = await RouterTestingHarness.create(url);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(heading);
  });

  it.each(['/invite', '/welcome'])('shows the due date on %s', async (url) => {
    const harness = await RouterTestingHarness.create(url);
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
    expect(page.querySelector<HTMLTextAreaElement>('#help')?.value).toContain('Hi Carlos');
    await click('Send to Carlos');
    expect(page.textContent).toContain('Carlos has your question');
    await click('Pay $3,167');
    expect(page.textContent).toContain('Paid* $3,167');
    expect(TestBed.inject(Progress).events().map((e) => e.detail)).toEqual(['without asking Guide', 'asked manager', 'paid']);
    expect(TestBed.inject(Progress).tasksDone()).toEqual(['bill_resolved']);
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
