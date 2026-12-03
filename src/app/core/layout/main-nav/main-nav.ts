import {
  Component,
  DestroyRef,
  type ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { Icon } from '../../../shared/ui/icon/icon';
import { NAV_ITEMS } from '../nav-items';

/**
 * Pill navigation. When the pills don't fit (tablet widths) the list scrolls horizontally and
 * the arrow buttons from the mockup appear; the active pill is kept in view.
 */
@Component({
  selector: 'app-main-nav',
  imports: [RouterLink, RouterLinkActive, Icon],
  templateUrl: './main-nav.html',
  styleUrl: './main-nav.scss',
})
export class MainNav {
  protected readonly items = NAV_ITEMS;
  protected readonly overflowing = signal(false);
  protected readonly canScrollBack = signal(false);
  protected readonly canScrollForward = signal(false);

  private readonly list = viewChild.required<ElementRef<HTMLUListElement>>('list');

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const list = this.list().nativeElement;
      const observer = new ResizeObserver(() => {
        this.updateScrollState();
      });
      observer.observe(list);
      destroyRef.onDestroy(() => {
        observer.disconnect();
      });
      this.revealActiveItem();
    });

    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.revealActiveItem();
      });
  }

  protected scroll(direction: -1 | 1): void {
    const list = this.list().nativeElement;
    list.scrollBy({ left: direction * list.clientWidth * 0.8, behavior: 'smooth' });
  }

  protected updateScrollState(): void {
    const list = this.list().nativeElement;
    const maxScroll = list.scrollWidth - list.clientWidth;
    this.overflowing.set(maxScroll > 1);
    this.canScrollBack.set(list.scrollLeft > 1);
    this.canScrollForward.set(list.scrollLeft < maxScroll - 1);
  }

  private revealActiveItem(): void {
    const active = this.list().nativeElement.querySelector('[aria-current="page"]');
    active?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
