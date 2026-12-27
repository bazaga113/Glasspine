import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BILL_DUE, CHARGES, RESIDENT, SETUP_HELPER } from '../../shared/lease';
import { Progress, deviceType } from '../progress';

@Component({
  imports: [CurrencyPipe],
  template: `
    <p class="day">Day 0: {{ resident.name }} signs the lease</p>
    <h1>The invite leads with something they <em>need</em></h1>
    <p>It goes out automatically at signing, by text and email, so it doesn’t depend on a manager remembering.</p>

    <section class="panel">
      <p class="asked">Text message to {{ resident.name }}</p>
      <blockquote>
        Hi {{ resident.name }}, welcome to {{ resident.property }}. Your first bill is {{ total | currency: 'USD' : 'symbol' : '1.0-0' }}, <strong>due {{ due }}</strong>.
        Set up your account now to see what each charge is for and pay on time.
      </blockquote>
      <button (click)="open()">Set up my account</button>
      <p>Prefer to talk? <button class="link" [disabled]="called()" (click)="called.set(true)">{{ called() ? 'Call requested*' : 'Ask for a call' }}</button>
        and {{ helper }} will set it up with you.</p>
    </section>
    <p><strong>Instead of:</strong> “Welcome to Glasspine! Create your account to get started.”</p>
    <p class="asked">Everyone gets the same invite and the same offer of a call, whatever their age or phone.</p>
  `,
})
export class Invite {
  private readonly progress = inject(Progress);
  private readonly router = inject(Router);
  protected readonly resident = RESIDENT;
  protected readonly helper = SETUP_HELPER;
  protected readonly due = BILL_DUE;
  protected readonly total = CHARGES.reduce((sum, c) => sum + c.amount, 0);
  protected readonly called = signal(false);

  protected open() {
    if (!this.progress.done('first_login')) this.progress.track('first_login', 2, `${deviceType(navigator.userAgent)}, 2 days after signing`);
    this.router.navigateByUrl('/welcome');
  }
}
