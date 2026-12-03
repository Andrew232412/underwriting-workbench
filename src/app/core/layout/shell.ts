import { Component, type ElementRef, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, pairwise, startWith } from 'rxjs';
import { ToastOutlet } from '../notifications/toast-outlet';
import { Header } from './header/header';
import { MainNav } from './main-nav/main-nav';
import { NavigationProgress } from './navigation-progress';

/**
 * App frame: skip link, header, primary navigation, main content, toasts.
 * After a page change, focus moves to <main> so keyboard and screen-reader users start at the new
 * content. Query-only changes (filters, sorting) and moves between a page and its child routes
 * (a routed dialog such as /accounts/103/policies/new) keep focus where it is, so dialogs can
 * return focus to the control that opened them.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Header, MainNav, NavigationProgress, ToastOutlet],
  template: `
    <a class="skip-link" href="#main" (click)="focusMain($event)">Skip to main content</a>
    <app-navigation-progress />
    <app-header />
    <div class="shell__nav page-container">
      <app-main-nav />
    </div>
    <main #main id="main" class="shell__main page-container" tabindex="-1">
      <router-outlet />
    </main>
    <app-toast-outlet />
  `,
  styles: `
    .skip-link {
      position: absolute;
      inset-block-start: var(--space-2);
      inset-inline-start: var(--space-2);
      z-index: var(--z-overlay);
      padding: var(--space-2) var(--space-4);
      border-radius: var(--radius-sm);
      background: var(--color-primary-fill);
      color: var(--color-text-on-accent);
      transform: translateY(-200%);

      &:focus {
        transform: none;
      }
    }

    .shell__nav {
      padding-block: var(--space-4);
    }

    .shell__main {
      display: block;
      padding-block: var(--space-4) var(--space-12);

      &:focus {
        outline: none;
      }
    }
  `,
})
export class Shell {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        map((e) => e.urlAfterRedirects.split(/[?#]/)[0]),
        startWith(null),
        pairwise(),
        filter(
          ([previous, current]) =>
            previous !== null && previous !== undefined && !isSamePage(previous, current ?? ''),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.main().nativeElement.focus({ preventScroll: true });
      });
  }

  protected focusMain(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}

/** Same path, or one path nested in the other (a page and its child routes). */
export function isSamePage(previous: string, current: string): boolean {
  return (
    previous === current || current.startsWith(`${previous}/`) || previous.startsWith(`${current}/`)
  );
}
