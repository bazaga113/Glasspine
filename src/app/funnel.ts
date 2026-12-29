import { DecimalPipe, PercentPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { BY_AGE, BY_DEVICE, EFFORT, EVERYONE, MIN_GROUP, TEST_FOR, canShow, compare, steps, sum } from '../shared/funnel';

const VIEWS = [
  { id: 'all', label: 'Everyone', split: EVERYONE },
  { id: 'age', label: 'By age band', split: BY_AGE },
  { id: 'device', label: 'By device', split: BY_DEVICE },
];

@Component({
  selector: 'app-funnel',
  imports: [DecimalPipe, PercentPipe],
  template: `
    <h2>Where new residents stop</h2>
    <p class="simulated"><strong>Simulated data</strong> for 2,400 residents with the current experience.</p>
    <fieldset class="segmented"><legend>Show</legend>
      @for (v of views; track v.id) {
        <label><input type="radio" name="funnel" [checked]="v.id === view().id" (change)="view.set(v)" /> {{ v.label }}</label>
      }
    </fieldset>

    @if (view().id === 'all') {
      <ol class="funnel">
        @for (b of bars; track b.stage) {
          <li><span>{{ b.stage }}</span><span class="track"><i [style.width.%]="b.share * 100"></i></span><span>{{ b.count | number }} <small>{{ b.share | percent }}</small></span></li>
        }
      </ol>
      <p>Most of the loss comes before anyone sees the product: {{ neverIn | percent }} never log in. Those who do take a median of {{ medianDays }} days after signing.</p>
      <h3>How hard each step is</h3>
      <div class="scroll"><table>
        <caption>Everyone who started the step, finished or not (simulated)</caption>
        <thead><tr><th scope="col">Step</th><th scope="col">Median time spent</th><th scope="col">Average stops</th><th scope="col">What it suggests</th></tr></thead>
        <tbody>@for (e of effort; track e.step) { <tr><th scope="row">{{ e.step }}</th><td>{{ e.medianMinutes }} min</td><td>{{ e.meanStops }}</td><td>{{ e.suggests }}</td></tr> }</tbody>
      </table></div>
      <p>The bars show <strong>where</strong> people drop off. Time and stops suggest <strong>why</strong>.</p>
    } @else if (!showable()) {
      <p>Hidden, because at least one group has fewer than {{ min }} residents.</p>
    } @else {
      <div class="scroll">
        <table>
          <caption>Share who reach each step, out of those who reached the one before</caption>
          <thead><tr><th scope="col">{{ view().id === 'age' ? 'Age' : 'Device' }}</th>
            @for (s of view().split.stages.slice(1); track s) { <th scope="col">{{ s }}</th> }
            <th scope="col">Median days to first login</th></tr></thead>
          <tbody>
            @for (g of groups(); track g.label) {
              <tr><th scope="row">{{ g.label }}</th>
                @for (r of g.rates; track $index) {
                  <td [class.lag]="$index === g.worst">{{ r | percent }}@if ($index === g.worst) { <small>▼ {{ points(g.gaps[$index]) }} below all</small> }</td>
                }
                <td>{{ g.medianDays }}</td></tr>
            }
            <tr class="all"><th scope="row">All</th>@for (r of overall(); track $index) { <td>{{ r | percent }}</td> }<td>{{ medianDays }}</td></tr>
          </tbody>
        </table>
      </div>
      <h3>What to test first</h3>
      <ul>
        @for (g of lagging(); track g.label) { <li><strong>{{ g.label }}</strong> falls behind at “{{ g.stage }}”: {{ tests[g.stage!] }}.</li> }
      </ul>
      @if (view().id === 'age') {
        <p>Age shows who is missing, and the step suggests why. Each fix is offered to everyone.</p>
        <p class="asked">Age is optional, asked once at signing, and stored in bands. It’s reported only in groups of {{ min }} or more. Property managers, screening and Guide never see it.</p>
      } @else {
        <p class="asked">This starts when someone opens the invite, because their device is unknown before that.</p>
      }
    }
  `,
})
export class Funnel {
  protected readonly views = VIEWS;
  protected readonly view = signal(VIEWS[0]);
  protected readonly effort = EFFORT;
  protected readonly min = MIN_GROUP;
  protected readonly tests = TEST_FOR;
  protected readonly medianDays = EVERYONE.groups[0].medianDays;
  private readonly all = EVERYONE.groups[0].counts;
  protected readonly bars = EVERYONE.stages.map((stage, i) => ({ stage, count: this.all[i], share: this.all[i] / this.all[0] }));
  protected readonly neverIn = 1 - this.all[2] / this.all[0];
  protected readonly showable = computed(() => canShow(this.view().split));
  protected readonly groups = computed(() => compare(this.view().split));
  protected readonly overall = computed(() => steps(sum(this.view().split.groups)));
  protected readonly lagging = computed(() => this.groups().filter((g) => g.stage));
  protected points(gap: number) { return `${Math.round(-gap * 100)} pts`; }
}
