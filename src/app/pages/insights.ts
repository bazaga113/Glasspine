import { PercentPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { DAYS, MAX_CONTACT_INCREASE, MAX_MISSED, SCENARIOS, TARGET_LIFT, evaluate, rate } from '../../shared/experiment';
import { Funnel } from '../funnel';
import { Language } from '../language';
import { Progress } from '../progress';
import { StepTracker } from '../step-tracker';

const W = 640, H = 260, LEFT = 44, RIGHT = 120, TOP = 14, BOTTOM = 34, MAX = 0.5;
const x = (day: number) => LEFT + (day / 21) * (W - LEFT - RIGHT);
const y = (v: number) => H - BOTTOM - (v / MAX) * (H - TOP - BOTTOM);

@Component({
  imports: [Funnel, PercentPipe],
  host: { lang: 'en' }, // Written for the team, so it isn't translated.
  template: `
    @if (lang() === 'es') { <p class="simulated" lang="es">Esta página es para el equipo y solo está en inglés.</p> }
    <h1>Is it <em>working</em>?</h1>
    <p><strong>Active</strong> means two different real tasks finished in the first 21 days. Logging in or sending feedback doesn’t count.</p>

    <section>
      <h2>This demo resident</h2>
      <p class="big">{{ progress.active() ? 'Active' : 'Not active yet' }} <small>{{ progress.tasksDone().length }} of 2 tasks</small></p>
      @if (tracker.started()) {
        <div class="scroll"><table>
          <caption>Effort per step, tracked live in this demo</caption>
          <thead><tr><th scope="col">Step</th><th scope="col">Time spent</th><th scope="col">Stops before finishing</th><th scope="col">Finished</th></tr></thead>
          <tbody>
            @for (s of tracker.steps(); track s.label) {
              <tr><th scope="row">{{ s.label }}</th>
                @if (s.starts) { <td>{{ time(s.seconds) }}</td><td>{{ s.stops }}</td><td>{{ s.finished ? '✓ Yes' : 'Not yet' }}</td> }
                @else { <td colspan="3">Not started</td> }</tr>
            }
          </tbody>
        </table></div>
        <p class="asked">Time counts only while the page is open and in use. A stop is leaving the page or switching away before finishing. Only totals are kept, not clicks or typing.</p>
      }
      @if (progress.events().length) {
        <ul class="events">
          @for (e of progress.events(); track $index) { <li>Day {{ e.day }}: <code>{{ e.name }}</code> <span>{{ e.detail }}</span></li> }
        </ul>
      }
      @if (tracker.started() || progress.events().length) { <button class="link" (click)="progress.reset(); tracker.reset()">Reset the demo</button> }
      @else { <p>Nothing recorded yet. Start with the invite.</p> }
    </section>

    <section><app-funnel /></section>

    <section>
      <h2>The experiment</h2>
      <p>Would the new invite and the two Guide moments raise that 31%?</p>
      <p class="simulated"><strong>Simulated results.</strong> They show how the decision would be made, not that the idea works.</p>
      <fieldset class="segmented"><legend>What if the results looked like this?</legend>
        @for (s of scenarios; track s.id) {
          <label><input type="radio" name="scenario" [checked]="s.id === scenario().id" (change)="scenario.set(s)" /> {{ s.label }}</label>
        }
      </fieldset>

      <p class="decision">{{ decision() }}</p>

      <h3>Share of new residents who are active, by day of lease (simulated)</h3>
      <div class="legend"><span><i class="guided"></i>New experience</span><span><i class="control"></i>Current experience</span></div>
      <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" role="img" [attr.aria-label]="summary()" (pointermove)="move($event)" (pointerleave)="hover.set(null)">
        @for (t of ticks; track t) {
          <line class="grid" [attr.x1]="left" [attr.x2]="plotRight" [attr.y1]="y(t)" [attr.y2]="y(t)" />
          <text [attr.x]="left - 8" [attr.y]="y(t) + 4" text-anchor="end">{{ t | percent }}</text>
        }
        @for (d of dayTicks; track d) { <text [attr.x]="x(d)" [attr.y]="h - 12" text-anchor="middle">Day {{ d }}</text> }
        @if (hover(); as p) { <line class="cross" [attr.x1]="p.x" [attr.x2]="p.x" [attr.y1]="y(max)" [attr.y2]="y(0)" /> }
        @for (l of lines(); track l.id) {
          <polyline [attr.class]="l.id" [attr.points]="l.points" />
          <circle [attr.class]="l.id" [attr.cx]="plotRight" [attr.cy]="y(l.end)" r="5" />
          <text class="end" [attr.x]="plotRight + 12" [attr.y]="y(l.end) + (l.id === 'guided' ? -2 : 12)">{{ l.name }} {{ l.end | percent }}</text>
        }
      </svg>
      <p class="readout" aria-hidden="true">
        @if (hover(); as p) { Day {{ p.day }}: {{ p.guided | percent }} new, {{ p.control | percent }} current }
        @else { Point at the chart to read a day. }
      </p>
      <details><summary>Show the numbers</summary>
        <table><thead><tr><th>Day</th><th>New</th><th>Current</th></tr></thead>
          <tbody>@for (p of points(); track p.day) { <tr><td>{{ p.day }}</td><td>{{ p.guided | percent }}</td><td>{{ p.control | percent }}</td></tr> }</tbody></table>
      </details>

      <h3>What decides it</h3>
      <div class="scroll"><table>
        <thead><tr><th>Check</th><th>Result</th><th>Needed</th><th></th></tr></thead>
        <tbody>
          <tr><th scope="row">Increase in active residents</th>
            <td>{{ pts(result().lift) }} (95% range {{ pts(result().low) }} to {{ pts(result().high) }})</td>
            <td>Low end at least {{ pts(target) }}</td><td class="met">{{ result().low >= target ? '✓ Met' : '✗ Not met' }}</td></tr>
          <tr><th scope="row">Emergencies Guide rated too low</th>
            <td>{{ scenario().missedEmergencyRate | percent: '1.1-1' }}</td>
            <td>{{ maxMissed | percent }} or less</td><td class="met">{{ scenario().missedEmergencyRate <= maxMissed ? '✓ Met' : '✗ Not met' }}</td></tr>
          <tr><th scope="row">Change in messages to managers</th>
            <td>{{ scenario().managerContactChange > 0 ? '+' : '' }}{{ scenario().managerContactChange | percent }}</td>
            <td>+{{ maxContact | percent }} or less</td><td class="met">{{ scenario().managerContactChange <= maxContact ? '✓ Met' : '✗ Not met' }}</td></tr>
        </tbody>
      </table></div>
      <p>Buildings are assigned at random, because neighbors talk. Today’s active residents may simply be keener, so comparing them with inactive ones can’t show what caused the difference.</p>
    </section>
  `,
})
export class Insights {
  protected readonly progress = inject(Progress);
  protected readonly tracker = inject(StepTracker);
  protected readonly lang = inject(Language).lang;
  protected readonly scenarios = SCENARIOS;
  protected readonly scenario = signal(SCENARIOS[0]);
  protected readonly result = computed(() => evaluate(this.scenario()));
  protected readonly points = computed(() => DAYS.map((day, i) => ({
    day, x: x(day), guided: rate(this.scenario().guided, i), control: rate(this.scenario().control, i),
  })));
  protected readonly hover = signal<{ day: number; x: number; guided: number; control: number } | null>(null);
  protected readonly lines = computed(() => {
    const p = this.points(), last = p[p.length - 1];
    const path = (k: 'guided' | 'control') => p.map((q) => `${q.x},${y(q[k])}`).join(' ');
    return [
      { id: 'control', name: 'Current', points: path('control'), end: last.control },
      { id: 'guided', name: 'New', points: path('guided'), end: last.guided },
    ];
  });
  protected readonly summary = computed(() =>
    `Simulated. By day 21, ${Math.round(this.result().guided * 100)}% are active with the new experience and ${Math.round(this.result().control * 100)}% with the current experience.`);
  protected readonly decision = computed(() => ({
    expand: 'Decision: expand to more buildings.',
    hold: 'Decision: don’t expand. The gain is too small or too uncertain.',
    stop: 'Decision: stop and fix safety first, even though more residents are active.',
  })[this.result().decision]);

  protected readonly w = W; protected readonly h = H; protected readonly left = LEFT; protected readonly plotRight = W - RIGHT;
  protected readonly max = MAX; protected readonly x = x; protected readonly y = y;
  protected readonly ticks = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
  protected readonly dayTicks = [0, 7, 14, 21];
  protected readonly target = TARGET_LIFT; protected readonly maxMissed = MAX_MISSED; protected readonly maxContact = MAX_CONTACT_INCREASE;

  protected time(s: number) { return s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min ${s % 60} sec`; }

  protected pts(v: number) { return `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(1)} pts`; }

  protected move(e: PointerEvent) {
    const box = (e.currentTarget as SVGElement).getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * W;
    this.hover.set(this.points().reduce((a, b) => (Math.abs(b.x - at) < Math.abs(a.x - at) ? b : a)));
  }
}
