import { DecimalPipe, PercentPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { HISTORY, MIN_ASKED, PROBLEM_RATE, rankThemes } from '../shared/themes';
import { Progress } from './progress';

@Component({
  selector: 'app-themes',
  imports: [DecimalPipe, PercentPipe],
  template: `
    <h2>What people keep asking Guide</h2>
    <p>A repeat question means a bill, lease or screen is unclear. Fix that, rather than answering it again.</p>
    <p class="simulated"><strong>Simulated month of questions,</strong> plus {{ demo().length }} from this demo.</p>

    <div class="scroll">
      <table>
        <thead><tr><th scope="col">Theme</th><th scope="col">Asked</th><th scope="col">Unresolved</th><th scope="col">Main cause</th></tr></thead>
        <tbody>
          @for (t of themes(); track t.theme) {
            <tr><th scope="row">{{ t.label }}</th><td>{{ t.asked | number }}</td>
              <td [class.lag]="t.flagged">{{ t.rate | percent }}@if (t.flagged) { <small>▲ Needs a fix</small> }</td>
              <td>{{ t.flagged ? t.cause : '–' }}</td></tr>
          }
        </tbody>
      </table>
    </div>
    <p class="asked">Unresolved means the lease didn’t settle it, or the same resident asked again within 7 days. A theme needs a fix at {{ problemRate | percent }} unresolved, with at least {{ min }} questions.</p>

    <h3>Fix at the source</h3>
    <ol>@for (t of flagged(); track t.theme) { <li><strong>{{ t.label }}:</strong> {{ t.fix }}</li> }</ol>
    <p>A person approves each change, and lease wording goes to legal. The fix worked if unresolved questions on that theme fall for the next group of new residents.</p>
    <p class="asked">Only the theme and outcome are stored, not what residents typed.</p>
  `,
})
export class ThemesView {
  private readonly progress = inject(Progress);
  protected readonly min = MIN_ASKED;
  protected readonly problemRate = PROBLEM_RATE;
  protected readonly demo = computed(() => this.progress.events().flatMap((e) => (e.question ? [e.question] : [])));
  protected readonly themes = computed(() => rankThemes(HISTORY, this.demo()));
  protected readonly flagged = computed(() => this.themes().filter((t) => t.flagged));
}
