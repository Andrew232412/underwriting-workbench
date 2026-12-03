import { ViewportScroller } from '@angular/common';
import {
  DestroyRef,
  type EnvironmentProviders,
  inject,
  provideEnvironmentInitializer,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, Scroll } from '@angular/router';
import { filter } from 'rxjs';
import { isSamePage, pathOf } from './same-page';

/**
 * Scroll policy for router navigations. Pair it with
 * `withInMemoryScrolling({ scrollPositionRestoration: 'disabled', anchorScrolling: 'enabled' })`:
 * the router keeps scrolling to anchors, this handles everything else.
 *
 * - Back / Forward: restore the position the page had.
 * - Another page: start at the top.
 * - The same page with other query params (filters, sorting, paging, tabs) or one of its child
 *   routes (a routed dialog): stay where the user is. The router's own 'enabled' mode scrolls to
 *   the top on every one of these, because it can't tell them from a new page.
 */
export function providePageScrolling(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const scroller = inject(ViewportScroller);
    scroller.setHistoryScrollRestoration('manual');
    let previousPath: string | null = null;

    inject(Router)
      .events.pipe(
        filter((e): e is Scroll => e instanceof Scroll && e.routerEvent instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((e) => {
        const path = pathOf((e.routerEvent as NavigationEnd).urlAfterRedirects);
        const newPage = previousPath !== null && !isSamePage(previousPath, path);
        previousPath = path;

        if (e.position) {
          scroller.scrollToPosition(e.position, { behavior: 'instant' });
        } else if (newPage && !e.anchor) {
          scroller.scrollToPosition([0, 0], { behavior: 'instant' });
        }
      });
  });
}
