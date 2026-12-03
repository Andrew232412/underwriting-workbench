import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastOutlet } from './core/notifications/toast-outlet';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastOutlet],
  template: `
    <main id="main">
      <h1>Underwriting Workbench</h1>
      <router-outlet />
    </main>
    <app-toast-outlet />
  `,
})
export class App {}
