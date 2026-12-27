import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Answer, Reply } from '../../shared/guide';
import { BILL_DUE, CHARGES, MANAGER, RESIDENT, questionFor } from '../../shared/lease';
import { GuideApi } from '../guide-api';
import { Progress } from '../progress';
import { SourceNote } from '../source-note';

const DAY = 2;

@Component({
  imports: [CurrencyPipe, RouterLink, SourceNote],
  template: `
    <p class="day">Day 2 of the lease</p>
    <h1>Welcome home, {{ resident.name }}. Here’s your <em>first bill</em>.</h1>
    <p><strong>Due {{ due }}, 3 days from now.</strong> First bills are bigger than usual. Ask about any charge before you pay.</p>

    <section>
    <table class="bill">
      <caption class="sr">First bill</caption>
      <tbody>
        @for (c of charges; track c.id) {
          <tr>
            <th scope="row">{{ c.label }}</th>
            <td class="num">{{ c.amount | currency }}</td>
            <td><button class="link" [disabled]="busy()" (click)="ask(question(c))" [attr.aria-label]="'Explain ' + c.label">Explain</button></td>
          </tr>
        }
      </tbody>
      <tfoot><tr><th scope="row">Total</th><td class="num">{{ total | currency }}</td><td></td></tr></tfoot>
    </table>
    </section>

    <form (submit)="$event.preventDefault(); ask(box.value)">
      <label for="q">Or ask in your own words</label>
      <div class="row">
        <input #box id="q" maxlength="1000" placeholder="Will I pay this much every month?" autocomplete="off" />
        <button [disabled]="busy()">Ask Guide</button>
      </div>
    </form>

    <div aria-live="polite">
      @if (busy()) { <p class="panel">Checking your lease…</p> }
      @if (reply(); as r) {
        <section class="panel">
          <p class="asked">{{ asked() }}</p>
          @if (r.result; as a) {
            @if (!a.covered) { <p class="flag">Your lease doesn’t settle this</p> }
            <p>{{ a.answer }}</p>
            <app-source-note [source]="r.source" [clauseIds]="a.clauseIds" [note]="r.note" />
            @if (a.managerDraft) {
              <label for="draft">Message to {{ manager }}, your property manager</label>
              <textarea #draft id="draft" rows="4" [value]="a.managerDraft"></textarea>
              <button [disabled]="sent()" (click)="send()">{{ sent() ? 'Sent*' : 'Send message' }}</button>
            }
          } @else {
            <p class="flag">Guide can’t answer right now</p>
            <p>{{ r.note }}</p>
          }
        </section>
      }
    </div>

    @if (helpOpen()) {
      <section>
        <h2>Let’s get your question answered</h2>
        <label for="help">Message {{ manager }}, your property manager</label>
        <textarea #help id="help" rows="4" [value]="helpDraft()"></textarea>
        <div class="row">
          <button [disabled]="contacted()" (click)="contact('message')">{{ contacted() === 'message' ? 'Sent*' : 'Send to ' + manager }}</button>
          <button class="link" [disabled]="contacted()" (click)="contact('call')">{{ contacted() === 'call' ? 'Call requested*' : 'Ask for a call instead' }}</button>
        </div>
      </section>
    }

    @if (progress.done('bill_resolved') && (!helpOpen() || contacted())) {
      <section class="done">
        <p><strong>{{ confirmed() ? 'First bill sorted.' : manager + ' has your question.' }}</strong> That’s one real task done.</p>
        @if (!practiced()) { <p>Next, see how maintenance works before you need it.</p> }
        <div class="row choices">
          @if (!practiced()) { <a class="button" routerLink="/practice">Try a practice request</a> }
          <a class="button" [class.secondary]="!practiced()" routerLink="/maintenance">Skip ahead to day 11</a>
          @if (confirmed() && !helpOpen()) { <button class="link" (click)="stillUnsure()">I still have questions</button> }
        </div>
      </section>
    } @else {
      <div class="row choices">
        <button (click)="makesSense()">My bill makes sense</button>
        @if (!helpOpen()) { <button class="secondary" (click)="stillUnsure()">I still have questions</button> }
      </div>
    }
  `,
})
export class Welcome {
  private readonly api = inject(GuideApi);
  protected readonly progress = inject(Progress);
  protected readonly resident = RESIDENT;
  protected readonly manager = MANAGER;
  protected readonly due = BILL_DUE;
  protected readonly charges = CHARGES;
  protected readonly total = CHARGES.reduce((sum, c) => sum + c.amount, 0);
  protected readonly question = questionFor;
  protected readonly busy = signal(false);
  protected readonly asked = signal('');
  protected readonly sent = signal(false);
  protected readonly reply = signal<Reply<Answer> | null>(null);

  protected readonly helpOpen = signal(false);
  protected readonly helpDraft = signal('');
  protected readonly contacted = signal<'message' | 'call' | null>(null);
  protected readonly practiced = computed(() => this.progress.done('hello_sent'));
  protected readonly confirmed = computed(() => !this.progress.events().some((e) => e.name === 'bill_resolved' && e.detail !== 'confirmed'));

  /** Goes straight to a person. If Guide already drafted a message, use that one. */
  protected stillUnsure() {
    this.progress.track('still_unsure', DAY, this.reply() ? 'after asking Guide' : 'without asking Guide');
    const drafted = this.reply()?.result?.managerDraft && !this.sent();
    if (!drafted) {
      this.helpDraft.set(`Hi ${MANAGER}, I still have a question about my first bill${this.asked() ? `: ${this.asked()}` : '. '}`);
      this.helpOpen.set(true);
    }
    setTimeout(() => document.getElementById(drafted ? 'draft' : 'help')?.focus());
  }

  protected makesSense() {
    this.helpOpen.set(false);
    if (!this.progress.done('bill_resolved')) this.progress.track('bill_resolved', DAY, 'confirmed');
  }

  protected contact(how: 'message' | 'call') {
    this.contacted.set(how);
    this.progress.track('bill_resolved', DAY, how === 'call' ? 'asked for a call' : 'asked manager');
  }

  protected async ask(text: string) {
    text = text.trim();
    if (!text || this.busy()) return;
    this.busy.set(true);
    this.reply.set(null);
    this.sent.set(false);
    this.asked.set(text);
    const reply = await this.api.ask(text);
    this.reply.set(reply);
    this.busy.set(false);
    if (reply.result) this.progress.track('charge_explained', DAY, `${reply.source}, ${reply.result.covered ? 'in lease' : 'not in lease'}`,
      { theme: reply.result.theme, settled: reply.result.covered });
  }

  protected send() {
    this.sent.set(true);
    if (!this.progress.done('bill_resolved')) this.progress.track('bill_resolved', DAY, 'asked manager');
  }
}
