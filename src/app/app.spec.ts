import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { Progress } from './progress';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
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

  it('routes unanswered bill questions to the manager', async () => {
    const harness = await RouterTestingHarness.create('/welcome');
    const page = harness.routeNativeElement!;
    const click = async (text: string) => {
      [...page.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!.click();
      await harness.fixture.whenStable();
    };
    await click('My bill makes sense');
    expect(page.textContent).toContain('First bill sorted');
    await click('I still have questions');
    expect(page.textContent).not.toContain('First bill sorted');
    expect(page.querySelector<HTMLTextAreaElement>('#help')?.value).toContain('Hi Carlos');
    await click('Send to Carlos');
    expect(page.textContent).toContain('Carlos has your question');
    expect(TestBed.inject(Progress).events().map((e) => e.name)).toEqual(['bill_resolved', 'still_unsure', 'bill_resolved']);
  });

  it('lets a new resident practice without counting it as a real task', async () => {
    const harness = await RouterTestingHarness.create('/practice');
    const page = harness.routeNativeElement!;
    const click = async (text: string) => {
      [...page.querySelectorAll('button')].find((b) => b.textContent?.includes(text))!.click();
      await harness.fixture.whenStable();
    };
    expect(page.querySelector<HTMLTextAreaElement>('#p-details')?.value).toContain('Melissa');
    await click('Send practice request');
    expect(page.textContent).toContain('Practice request sent');
    expect(TestBed.inject(Progress).events()).toMatchObject([{ name: 'hello_sent', day: 2 }]);
    expect(TestBed.inject(Progress).tasksDone()).toEqual([]);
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
