import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <main id="main">
      <h1>Underwriting Workbench</h1>
      <router-outlet />
    </main>
  `,
})
export class App {}
