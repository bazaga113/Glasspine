import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Reply, Triage } from '../../shared/guide';
import { EMERGENCY_LINE, EXAMPLE_PROBLEM } from '../../shared/lease';
import { GuideApi } from '../guide-api';
import { Progress } from '../progress';
import { SourceNote } from '../source-note';

const DAY = 11;

@Component({
  imports: [RouterLink, SourceNote],
  template: `
    <p class="day">Day 11 of the lease</p>
    <h1>Something wrong <em>at home</em>?</h1>
    <p>Describe it, and Guide will help you decide how urgent it is and write the request.</p>
    <p class="safety">Smell gas, see fire, or feel unsafe? Leave and call 911. 24-hour line: <strong>{{ line }}</strong></p>

    <form (submit)="$event.preventDefault(); assess(problem.value)">
      <label for="problem">What’s happening?</label>
      <textarea #problem id="problem" rows="3" maxlength="1000"></textarea>
      <div class="row">
        <button [disabled]="busy()">How urgent is this?</button>
        <button type="button" class="link" (click)="problem.value = example">Use the example</button>
      </div>
    </form>

    <div aria-live="polite">
      @if (busy()) { <p class="panel">Checking how urgent this is…</p> }
      @if (reply(); as r) {
        <section class="panel">
          @if (r.result; as t) {
            <p class="urgency" [class]="t.urgency">{{ labels[t.urgency] }}</p>
            <p>{{ t.why }}</p>
            <h2>Do now</h2>
            <ul>@for (step of t.doNow; track $index) { <li>{{ step }}</li> }</ul>
            <app-source-note [source]="r.source" [clauseIds]="t.clauseIds" [note]="r.note" />
          } @else {
            <p class="flag">Guide can’t assess this right now</p>
            <p>{{ r.note }} You can still send the request. If you’re unsure whether it can wait, call {{ line }}.</p>
          }
        </section>

        <section class="panel">
          <h2>Your request</h2>
          <p>Check it before you send it. You can change anything.</p>
          <label for="title">Title</label>
          <input #title id="title" [value]="r.result?.request?.title ?? ''" />
          <label for="details">Details</label>
          <textarea #details id="details" rows="4" [value]="r.result?.request?.details ?? asked()"></textarea>
          <button [disabled]="sent() || busy()" (click)="submit(r)">{{ sent() ? 'Sent*' : 'Send request' }}</button>
        </section>
      }
    </div>

    @if (sent()) {
      <section class="done">
        <p><strong>Request sent.</strong>
          {{ progress.active() ? 'Two real tasks in the first 21 days, so this resident now counts as active.' : 'One more real task and this resident counts as active.' }}</p>
        <a class="button" routerLink="/insights">See whether it’s working</a>
      </section>
    }
  `,
})
export class Maintenance {
  private readonly api = inject(GuideApi);
  protected readonly progress = inject(Progress);
  protected readonly line = EMERGENCY_LINE;
  protected readonly example = EXAMPLE_PROBLEM;
  protected readonly labels = { emergency: 'Emergency: act now', urgent: 'Urgent: within 1 business day', routine: 'Routine: within 5 business days' };
  protected readonly busy = signal(false);
  protected readonly asked = signal('');
  protected readonly sent = signal(false);
  protected readonly reply = signal<Reply<Triage> | null>(null);

  protected async assess(text: string) {
    text = text.trim();
    if (!text || this.busy()) return;
    this.busy.set(true);
    this.reply.set(null);
    this.sent.set(false);
    this.asked.set(text);
    const reply = await this.api.triage(text);
    this.reply.set(reply);
    this.busy.set(false);
    if (reply.result) this.progress.track('problem_assessed', DAY, `${reply.source}, ${reply.result.urgency}`);
  }

  protected submit(reply: Reply<Triage>) {
    this.sent.set(true);
    this.progress.track('maintenance_submitted', DAY, reply.result?.urgency ?? 'not assessed');
  }
}
