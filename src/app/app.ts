import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Gate } from './gate';
import { Language } from './language';
import { StepTracker } from './step-tracker';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly gate = inject(Gate);
  protected readonly language = inject(Language);
  protected readonly t = this.language.t;
  private readonly steps = inject(StepTracker); // Created here so it starts counting with the app.
  protected readonly wrong = signal(false);

  protected async unlock(entry: string) {
    this.wrong.set(false);
    this.wrong.set(!(await this.gate.tryPassword(entry)));
  }
}
