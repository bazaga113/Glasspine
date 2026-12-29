import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BILL_DUE, BILL_DUE_ES, CHARGES, RESIDENT, SETUP_HELPER } from '../../shared/lease';
import { Language } from '../language';
import { Progress, deviceType } from '../progress';

@Component({
  imports: [CurrencyPipe],
  template: `
    <p class="day">{{ t('Day 0:', 'Día 0:') }} <span>{{ resident.name }}</span> {{ t('signs the lease', 'firma el contrato') }}</p>
    <h1>{{ t('The invite leads with something they', 'La invitación empieza con algo que') }} <em>{{ t('need', 'necesitan') }}</em>{{ t(', and a reason to', ' y una razón para') }} <em>{{ t('start now', 'empezar ya') }}</em></h1>
    <p>{{ t('The bill and its due date are the call to action: set up the account now to pay on time. That gets residents using the app in their first days, not weeks later.',
      'La factura y su fecha de vencimiento son el llamado a la acción: crear la cuenta ahora para pagar a tiempo. Así los residentes usan la aplicación desde los primeros días, no semanas después.') }}</p>
    <p>{{ t('It goes out automatically at signing, by text and email, so it doesn’t depend on a manager remembering.',
      'Se envía automáticamente al firmar, por mensaje de texto y correo electrónico, así que no depende de que un administrador se acuerde.') }}</p>

    <section class="panel">
      <p class="asked">{{ t('Text message to', 'Mensaje de texto para') }} {{ resident.name }}</p>
      <blockquote>
        {{ t('Hi', 'Hola,') }} {{ resident.name }}{{ t(', welcome to', '. Le damos la bienvenida a') }} {{ resident.property }}. {{ t('Your first bill is', 'Su primera factura es de') }} {{ total | currency: 'USD' : 'symbol' : '1.0-0' }}{{ t(',', ' y') }} <strong>{{ t('due ' + due, 'vence el ' + dueEs) }}</strong>.
        {{ t('Set up your account now to pay on time.', 'Cree su cuenta ahora para pagar a tiempo.') }}
      </blockquote>
      <button (click)="open()">{{ t('Set up my account', 'Crear mi cuenta') }}</button>
      <p>{{ t('Prefer to talk?', '¿Prefiere hablar?') }} <button class="link" [disabled]="called()" (click)="called.set(true)">{{ called() ? t('Call requested*', 'Llamada solicitada*') : t('Ask for a call', 'Pida una llamada') }}</button>
        {{ t('and', 'y') }} {{ helper }} {{ t('will set it up with you.', 'le ayudará a crearla.') }}</p>
    </section>
    <aside><strong>{{ t('Assumed:', 'Supuesto:') }}</strong> {{ t('Inviting residents to the app likely isn’t standardized: when it’s sent, how it’s sent, and whether it’s sent at all can vary. When it is sent, the existing invite gives no reason to sign up and no real nudge. For example: “Welcome to Glasspine! Create your account to get started.”',
      'Es probable que la invitación a la aplicación no esté estandarizada: puede variar cuándo se envía, cómo se envía e incluso si se envía. Cuando se envía, la invitación actual no da una razón para registrarse ni un verdadero impulso. Por ejemplo: “¡Bienvenido a Glasspine! Cree su cuenta para comenzar”.') }}</aside>
    <aside><strong>{{ t('Deferred:', 'Pospuesto:') }}</strong> {{ t('Tailoring. For now, everyone gets the same invite and the same offer of a call, whatever their age or phone. With the proper data, the message can be tailored to the individual, such as their preferred language, channel and time of day.',
      'Personalización. Por ahora, todos reciben la misma invitación y la misma oferta de una llamada, sin importar su edad o teléfono. Con los datos adecuados, el mensaje se puede adaptar a cada persona, por ejemplo, a su idioma, canal y horario preferidos.') }}</aside>
  `,
})
export class Invite {
  private readonly progress = inject(Progress);
  private readonly router = inject(Router);
  protected readonly t = inject(Language).t;
  protected readonly resident = RESIDENT;
  protected readonly helper = SETUP_HELPER;
  protected readonly due = BILL_DUE;
  protected readonly dueEs = BILL_DUE_ES;
  protected readonly total = CHARGES.reduce((sum, c) => sum + c.amount, 0);
  protected readonly called = signal(false);

  protected open() {
    if (!this.progress.done('first_login')) this.progress.track('first_login', 2, `${deviceType(navigator.userAgent)}, 2 days after signing`);
    this.router.navigateByUrl('/welcome');
  }
}
