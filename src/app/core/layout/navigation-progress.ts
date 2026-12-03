import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
} from '@angular/router';
import { distinctUntilChanged, filter, map, of, switchMap, timer } from 'rxjs';

/** Only show the bar for navigations slower than this, to avoid flashing on instant ones. */
const SHOW_AFTER_MS = 150;

/** Thin top bar while a navigation (lazy chunk, resolver) is pending. */
@Component({
  selector: 'app-navigation-progress',
  template: `
    @if (navigating()) {
      <div class="progress" role="progressbar" aria-label="Loading page"></div>
    }
  `,
  styles: `
    .progress {
      position: fixed;
      inset: 0 0 auto;
      z-index: var(--z-overlay);
      height: 3px;
      overflow: hidden;
      background: rgb(59 130 246 / 20%);

      &::after {
        content: '';
        position: absolute;
        inset: 0 auto 0 0;
        width: 40%;
        background: var(--color-primary);
        animation: slide 1.1s var(--ease-standard) infinite;
      }
    }

    @keyframes slide {
      from {
        transform: translateX(-100%);
      }
      to {
        transform: translateX(250%);
      }
    }
  `,
})
export class NavigationProgress {
  protected readonly navigating = toSignal(
    inject(Router).events.pipe(
      filter(
        (e) =>
          e instanceof NavigationStart ||
          e instanceof NavigationEnd ||
          e instanceof NavigationCancel ||
          e instanceof NavigationError,
      ),
      map((e) => e instanceof NavigationStart),
      switchMap((started) => (started ? timer(SHOW_AFTER_MS).pipe(map(() => true)) : of(false))),
      distinctUntilChanged(),
    ),
    { initialValue: false },
  );
}
