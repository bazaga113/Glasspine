import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Gate } from './gate';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly gate = inject(Gate);
  protected readonly wrong = signal(false);

  protected async unlock(entry: string) {
    this.wrong.set(false);
    this.wrong.set(!(await this.gate.tryPassword(entry)));
  }
}
