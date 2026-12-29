import { Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Reply, Triage } from '../../shared/guide';
import { EMERGENCY_LINE, EXAMPLE_PROBLEM, EXAMPLE_PROBLEM_ES } from '../../shared/lease';
import { GuideApi } from '../guide-api';
import { Language } from '../language';
import { Progress } from '../progress';
import { SourceNote } from '../source-note';

const DAY = 11; // When this demo resident's sink leaks. The page itself is available from day 2.

@Component({
  imports: [RouterLink, SourceNote],
  template: `
    <p class="day">{{ t('Day 2 onward', 'Desde el día 2') }}</p>
    <h1>{{ t('Repeat engagement: use the app well, and', 'Uso repetido: aprovechar bien la aplicación y') }} <em>{{ t('value it', 'valorarla') }}</em></h1>
    <p>{{ t('Each return visit shows residents how to properly leverage the app, and why it’s worth using.', 'Cada visita les muestra a los residentes cómo aprovechar bien la aplicación y por qué vale la pena usarla.') }}</p>
    <section class="preview">
      <p class="safety">{{ t('Smell gas, see fire, or feel unsafe? Leave and call 911. 24-hour maintenance line:', '¿Huele a gas, ve fuego o se siente en peligro? Salga y llame al 911. Línea de mantenimiento de 24 horas:') }} <strong>{{ line }}</strong></p>

      <form (submit)="$event.preventDefault(); assess(problem.value)">
        <p>{{ t('Submit a maintenance request or share feedback, and we’ll get it to the right person.', 'Envíe una solicitud de mantenimiento o sus comentarios, y los haremos llegar a la persona indicada.') }}</p>
        <label for="problem">{{ t('In your own words, how can we help?', 'En sus propias palabras, ¿cómo podemos ayudarle?') }}</label>
        <textarea #problem id="problem" rows="3" maxlength="1000"></textarea>
        <div class="row">
          <button [disabled]="busy()">{{ t('Submit', 'Enviar') }}</button>
          <button type="button" class="secondary" (click)="problem.value = t(example, exampleEs)">{{ t('Give me an example', 'Deme un ejemplo') }}</button>
        </div>
      </form>

      <div aria-live="polite">
        @if (busy()) { <p class="panel">{{ t('Reading your message…', 'Leyendo su mensaje…') }}</p> }
        @if (reply(); as r) {
          <section class="panel">
            @if (r.result; as a) {
              @if (a.kind === 'feedback') { <p class="urgency">{{ t('Feedback on the app', 'Comentarios sobre la aplicación') }}</p> }
              @else { <p class="urgency" [class]="a.urgency">{{ t(labels[a.urgency], labelsEs[a.urgency]) }}</p> }
              <p>{{ a.why }}</p>
              @if (a.doNow.length) {
                <h2>{{ t('Do now', 'Haga esto ahora') }}</h2>
                <ul>@for (step of a.doNow; track $index) { <li>{{ step }}</li> }</ul>
              }
              <app-source-note [source]="r.source" [clauseIds]="a.clauseIds" [note]="r.note" />
            } @else {
              <p class="flag">{{ t('Guide can’t read this right now', 'Guide no puede leer esto en este momento') }}</p>
              <p>{{ r.note }} {{ t('You can still send the request. If you’re unsure whether it can wait, call', 'Aun así puede enviar la solicitud. Si no sabe si puede esperar, llame al') }} {{ line }}.</p>
            }
          </section>

          <section class="panel">
            <h2>{{ r.result?.kind === 'feedback' ? t('Your feedback', 'Sus comentarios') : t('Your request', 'Su solicitud') }}</h2>
            <p>{{ t('Check it before you send it. You can change anything.', 'Revise el texto antes de enviarlo. Puede cambiar lo que quiera.') }}</p>
            <label for="title">{{ t('Title', 'Título') }}</label>
            <input #title id="title" [value]="r.result?.request?.title ?? ''" />
            <label for="details">{{ t('Details', 'Detalles') }}</label>
            <textarea #details id="details" rows="4" [value]="r.result?.request?.details ?? asked()"></textarea>
            <button [disabled]="sent() || busy()" (click)="submit(r)">{{ sent() ? t('Sent*', 'Enviado*') : r.result?.kind === 'feedback' ? t('Send feedback', 'Enviar comentarios') : t('Send request', 'Enviar solicitud') }}</button>
          </section>
        }
      </div>
    </section>

    @if (sent() && reply()?.result?.kind !== 'feedback') {
      <section class="done">
        <p><strong>{{ t('Request sent.', 'Solicitud enviada.') }}</strong>
          {{ progress.active() ? t('Two real tasks in the first 21 days, so this resident now counts as active.', 'Dos tareas reales en los primeros 21 días: este residente ya cuenta como activo.')
            : t('One more real task and this resident counts as active.', 'Con una tarea real más, este residente contará como activo.') }}</p>
        <a class="button" routerLink="/insights">{{ t('See whether it’s working', 'Ver si está funcionando') }}</a>
      </section>
    }

    <aside><strong>{{ t('Assumed:', 'Supuesto:') }}</strong> {{ t('Tickets are sent by email today, not submitted through the app. Building ticketing into the app would be a new feature, so this page keeps the email step: residents write one message, and Guide would work out whether it’s a repair or feedback on the app. This expands existing functionality in an existing flow.',
      'Hoy las solicitudes se envían por correo electrónico, no a través de la aplicación. Integrarlas en la aplicación sería una función nueva, así que esta página mantiene el paso del correo: los residentes escriben un solo mensaje y Guide determinaría si es una reparación o un comentario sobre la aplicación. Esto amplía una función existente en un flujo existente.') }}</aside>
    <aside><strong>{{ t('Deferred:', 'Pospuesto:') }}</strong> {{ t('Timing. This page supports early adoption and proper use: a second real task brings residents back while the app is still new, and teaches them to report repairs here with the right urgency and details. Data will determine how important timing is, such as how soon that second task needs to happen. Emergencies still go to 911 and the 24-hour maintenance line.',
      'El momento. Esta página apoya la adopción temprana y el buen uso: una segunda tarea real hace que los residentes vuelvan mientras la aplicación aún es nueva y les enseña a reportar reparaciones aquí con la urgencia y los detalles correctos. Los datos determinarán qué tan importante es el momento, por ejemplo, qué tan pronto debe ocurrir esa segunda tarea. Las emergencias siguen yendo al 911 y a la línea de mantenimiento de 24 horas.') }}<br />
      {{ t('Connecting to Claude. For now, only canned answers come back: every message gets the same urgent example. Once connected, Guide would read each message, judge how urgent it is, and tell repairs from app feedback. Fixed safety rules already catch emergencies.',
      'Conectar con Claude. Por ahora solo se devuelven respuestas preparadas: todos los mensajes reciben el mismo ejemplo urgente. Una vez conectada, Guide leería cada mensaje, evaluaría qué tan urgente es y distinguiría las reparaciones de los comentarios. Las reglas de seguridad fijas ya detectan las emergencias.') }}</aside>
  `,
})
export class Maintenance {
  private readonly api = inject(GuideApi);
  protected readonly progress = inject(Progress);
  private readonly lang = inject(Language).lang;
  protected readonly t = inject(Language).t;
  protected readonly line = EMERGENCY_LINE;
  protected readonly example = EXAMPLE_PROBLEM;
  protected readonly exampleEs = EXAMPLE_PROBLEM_ES;
  protected readonly labels = { emergency: 'Emergency: act now', urgent: 'Urgent: within 1 business day', routine: 'Routine: within 5 business days' };
  protected readonly labelsEs = { emergency: 'Emergencia: actúe ya', urgent: 'Urgente: en 1 día hábil', routine: 'De rutina: en 5 días hábiles' };
  protected readonly busy = signal(false);
  protected readonly asked = signal('');
  protected readonly sent = signal(false);
  protected readonly reply = signal<Reply<Triage> | null>(null);

  private shownIn = this.lang();

  constructor() {
    // Switching language also switches advice already on screen. That matters most in an emergency.
    effect(() => {
      const lang = this.lang();
      untracked(() => {
        if (lang === this.shownIn) return;
        this.shownIn = lang;
        if (this.reply() && !this.busy()) this.load();
      });
    });
  }

  private async load() {
    this.busy.set(true);
    let lang, reply;
    do {
      lang = this.lang();
      reply = await this.api.triage(this.asked());
    } while (lang !== this.lang()); // Switched while waiting: ask again in the new language.
    this.reply.set(reply);
    this.busy.set(false);
    return reply;
  }

  protected async assess(text: string) {
    text = text.trim();
    if (!text || this.busy()) return;
    this.reply.set(null);
    this.sent.set(false);
    this.asked.set(text);
    const reply = await this.load();
    if (reply.result) this.progress.track('problem_assessed', DAY, `${reply.source}, ${reply.result.kind === 'feedback' ? 'feedback' : reply.result.urgency}`);
  }

  protected submit(reply: Reply<Triage>) {
    this.sent.set(true);
    if (reply.result?.kind === 'feedback') this.progress.track('feedback_sent', DAY, 'about the app, not counted');
    else this.progress.track('maintenance_submitted', DAY, reply.result?.urgency ?? 'not assessed');
  }
}
