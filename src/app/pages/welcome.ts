import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import type { Answer, Reply } from '../../shared/guide';
import { CHARGES, type Charge, MANAGER, questionFor } from '../../shared/lease';
import { GuideApi } from '../guide-api';
import { Language } from '../language';
import { Progress } from '../progress';
import { SourceNote } from '../source-note';

const DAY = 2;

@Component({
  imports: [CurrencyPipe, SourceNote],
  template: `
    <p class="day">{{ t('Day 2–30 of the lease', 'Días 2–30 del contrato') }}</p>
    <h1>{{ t('Once engaged, build', 'Una vez que participan, generar') }} <em>{{ t('trust', 'confianza') }}</em> {{ t('with Glasspine and the system', 'en Glasspine y en el sistema') }}</h1>
    <p>{{ t('Explain their first bill with Guide first, so staff have time for what needs a person.', 'Explicar su primera factura primero con Guide, para que el personal tenga tiempo para lo que necesita a una persona.') }}</p>
    <section class="preview">
      <p>{{ t('First bills are bigger than usual. Ask about any charge before you pay.', 'La primera factura suele ser más alta. Pregunte sobre cualquier cargo antes de pagar.') }}</p>

      <table class="bill">
        <caption class="sr">{{ t('First bill', 'Primera factura') }}</caption>
        <tbody>
          @for (c of charges; track c.id) {
            <tr>
              <th scope="row">{{ t(c.label, c.es) }}</th>
              <td class="num">{{ c.amount | currency }}</td>
              <td><button class="link" [disabled]="busy()" (click)="ask(question(c, lang()), c)" [attr.aria-label]="t('Explain ' + c.label, 'Explicar ' + c.es)">{{ t('Explain', 'Explicar') }}</button></td>
            </tr>
          }
        </tbody>
        <tfoot><tr><th scope="row">Total</th><td class="num">{{ total | currency }}</td><td></td></tr></tfoot>
      </table>

      <form (submit)="$event.preventDefault(); ask(box.value)">
        <label for="q">{{ t('Or ask in your own words', 'O pregunte con sus propias palabras') }}</label>
        <div class="row">
          <input #box id="q" maxlength="1000" [placeholder]="t('Will I pay this much every month?', '¿Pagaré esto todos los meses?')" autocomplete="off" />
          <button [disabled]="busy()">{{ t('Ask Guide', 'Preguntar') }}</button>
        </div>
      </form>

      <div aria-live="polite">
        @if (busy()) { <p class="panel">{{ t('Checking your lease…', 'Revisando su contrato…') }}</p> }
        @if (reply(); as r) {
          <section class="panel">
            <p class="asked">{{ asked() }}</p>
            @if (r.result; as a) {
              @if (!a.covered) { <p class="flag">{{ t('Your lease doesn’t settle this', 'Su contrato no aclara esto') }}</p> }
              @if (a.doNow) { <p class="urgency emergency">{{ t('Emergency: act now', 'Emergencia: actúe ya') }}</p> }
              <p>{{ a.answer }}</p>
              @if (a.doNow) {
                <h2>{{ t('Do now', 'Haga esto ahora') }}</h2>
                <ul>@for (step of a.doNow; track $index) { <li>{{ step }}</li> }</ul>
              }
              <app-source-note [source]="r.source" [clauseIds]="a.clauseIds" [note]="r.note" />
              @if (a.managerDraft) {
                <label for="draft">{{ t('Message to ' + manager + ', your property manager', 'Mensaje para ' + manager + ', de la administración') }}</label>
                <textarea #draft id="draft" rows="4" [value]="a.managerDraft"></textarea>
                <button [disabled]="sent()" (click)="send()">{{ sent() ? t('Sent*', 'Enviado*') : t('Send message', 'Enviar mensaje') }}</button>
              }
            } @else {
              <p class="flag">{{ t('Guide can’t answer right now', 'Guide no puede responder en este momento') }}</p>
              <p>{{ r.note }}</p>
            }
          </section>
        }
      </div>

      @if (helpOpen()) {
        <section>
          <h2>{{ t('Let’s get your question answered', 'Resolvamos su pregunta') }}</h2>
          <label for="help">{{ t('Message ' + manager + ', your property manager', 'Escriba a ' + manager + ', de la administración') }}</label>
          <textarea #help id="help" rows="4" [value]="helpDraft()"></textarea>
          <div class="row">
            <button [disabled]="contacted()" (click)="contact('message')">{{ contacted() === 'message' ? t('Sent*', 'Enviado*') : t('Send to ', 'Enviar a ') + manager }}</button>
            <button class="link" [disabled]="contacted()" (click)="contact('call')">{{ contacted() === 'call' ? t('Call requested*', 'Llamada solicitada*') : t('Ask for a call instead', 'Mejor pida una llamada') }}</button>
          </div>
        </section>
      }

      <div class="row choices">
        <button [disabled]="paid()" (click)="pay()">{{ paid() ? t('Paid*', 'Pagado*') : t('Pay', 'Pagar') }} {{ amount }}</button>
        <button class="secondary" (click)="stillUnsure()">{{ t('I still have questions', 'Todavía tengo preguntas') }}</button>
      </div>
    </section>

    <aside><strong>{{ t('Assumed:', 'Supuesto:') }}</strong> {{ t('The information already exists but is hard to reach. This moves the existing Glasspine Guide to where worry starts: the first bill.',
      'La información ya existe, pero es difícil de encontrar. Esto lleva la Glasspine Guide actual a donde empieza la preocupación: la primera factura.') }}</aside>
    <aside><strong>{{ t('Deferred:', 'Pospuesto:') }}</strong> {{ t('Timing. This page supports early adoption and proper use: residents finish a real task in their first days, and learn to check a charge with Guide before they pay or call the office. Data will determine how important timing is, such as whether help on day 2 works better than on day 10.',
      'El momento. Esta página apoya la adopción temprana y el buen uso: los residentes completan una tarea real en sus primeros días y aprenden a consultar un cargo con Guide antes de pagar o llamar a la oficina. Los datos determinarán qué tan importante es el momento, por ejemplo, si la ayuda funciona mejor el día 2 que el día 10.') }}</aside>
  `,
})
export class Welcome {
  private readonly api = inject(GuideApi);
  protected readonly progress = inject(Progress);
  protected readonly lang = inject(Language).lang;
  protected readonly t = inject(Language).t;
  protected readonly manager = MANAGER;
  protected readonly charges = CHARGES;
  protected readonly total = CHARGES.reduce((sum, c) => sum + c.amount, 0);
  protected readonly amount = `$${this.total.toLocaleString('en-US')}`;
  protected readonly question = questionFor;
  protected readonly busy = signal(false);
  protected readonly asked = signal('');
  private charge?: Charge;
  protected readonly sent = signal(false);
  protected readonly reply = signal<Reply<Answer> | null>(null);

  protected readonly helpOpen = signal(false);
  protected readonly helpDraft = signal('');
  protected readonly contacted = signal<'message' | 'call' | null>(null);
  protected readonly paid = computed(() => this.progress.events().some((e) => e.name === 'bill_resolved' && e.detail === 'paid'));

  private shownIn = this.lang();

  constructor() {
    // Switching language also switches what is already on screen, including an unedited draft.
    effect(() => {
      const lang = this.lang();
      untracked(() => {
        if (lang === this.shownIn) return;
        this.shownIn = lang;
        const help = document.querySelector<HTMLTextAreaElement>('#help');
        if (help?.value === this.helpDraft() && !this.contacted()) this.helpDraft.set(this.newHelpDraft());
        if (this.charge) this.asked.set(questionFor(this.charge, lang));
        if (this.reply() && !this.busy()) this.load();
      });
    });
  }

  private newHelpDraft() {
    // An emergency is not a bill question, so it stays out of the message to the manager.
    const about = this.asked() && this.reply()?.source !== 'rule' ? `: ${this.asked()}` : '. ';
    return this.t(`Hi ${MANAGER}, I still have a question about my first bill${about}`, `Hola, ${MANAGER}. Todavía tengo una pregunta sobre mi primera factura${about}`);
  }

  /** Goes straight to a person. If Guide already drafted a message, use that one. */
  protected stillUnsure() {
    if (this.helpOpen() && !this.contacted()) {
      document.getElementById('help')?.focus();
      return;
    }
    this.contacted.set(null);
    this.progress.track('still_unsure', DAY, this.reply() ? 'after asking Guide' : 'without asking Guide');
    const drafted = this.reply()?.result?.managerDraft && !this.sent();
    if (!drafted) {
      this.helpDraft.set(this.newHelpDraft());
      this.helpOpen.set(true);
    }
    setTimeout(() => document.getElementById(drafted ? 'draft' : 'help')?.focus());
  }

  /** Records the task only. No card details, no money. */
  protected pay() {
    if (!this.contacted()) this.helpOpen.set(false);
    this.progress.track('bill_resolved', DAY, 'paid');
  }

  protected contact(how: 'message' | 'call') {
    this.contacted.set(how);
    this.progress.track('bill_resolved', DAY, how === 'call' ? 'asked for a call' : 'asked manager');
  }

  protected async ask(text: string, charge?: Charge) {
    text = text.trim();
    if (!text || this.busy()) return;
    this.charge = charge;
    this.reply.set(null);
    this.sent.set(false);
    this.asked.set(text);
    const reply = await this.load();
    if (reply.source === 'rule') this.progress.track('problem_assessed', DAY, 'rule, emergency');
    else if (reply.result) this.progress.track('charge_explained', DAY, `${reply.source}, ${reply.result.covered ? 'in lease' : 'not in lease'}`);
  }

  private async load() {
    this.busy.set(true);
    let lang, reply;
    do {
      lang = this.lang();
      reply = await this.api.ask(this.asked());
    } while (lang !== this.lang()); // Switched while waiting: ask again in the new language.
    this.reply.set(reply);
    this.busy.set(false);
    return reply;
  }

  protected send() {
    this.sent.set(true);
    if (!this.progress.done('bill_resolved')) this.progress.track('bill_resolved', DAY, 'asked manager');
  }
}
