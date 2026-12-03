import { Service, signal } from '@angular/core';

export type ToastKind = 'success' | 'info' | 'error';

export interface Toast {
  readonly id: number;
  readonly kind: ToastKind;
  readonly message: string;
}

const DURATION_MS: Readonly<Record<ToastKind, number>> = { success: 4000, info: 5000, error: 8000 };
/** Identical messages within this window are shown once (e.g. several widgets failing together). */
export const DEDUPE_WINDOW_MS = 3000;
export const MAX_VISIBLE_TOASTS = 4;

/** App-wide notifications. Rendered by <app-toast-outlet> inside aria-live regions. */
@Service()
export class Toasts {
  private readonly items = signal<readonly Toast[]>([]);
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly lastShownAt = new Map<string, number>();
  private nextId = 1;

  readonly toasts = this.items.asReadonly();

  success(message: string): number | null {
    return this.show('success', message);
  }

  info(message: string): number | null {
    return this.show('info', message);
  }

  error(message: string): number | null {
    return this.show('error', message);
  }

  /** Returns the toast id, or null when an identical toast was shown moments ago. */
  show(kind: ToastKind, message: string): number | null {
    const key = `${kind}:${message}`;
    const now = Date.now();
    const last = this.lastShownAt.get(key);
    if (last !== undefined && now - last < DEDUPE_WINDOW_MS) return null;
    this.lastShownAt.set(key, now);

    const toast: Toast = { id: this.nextId++, kind, message };
    const next = [...this.items(), toast];
    for (const dropped of next.slice(0, Math.max(0, next.length - MAX_VISIBLE_TOASTS))) {
      this.clearTimer(dropped.id);
    }
    this.items.set(next.slice(-MAX_VISIBLE_TOASTS));
    this.startTimer(toast);
    return toast.id;
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    this.items.update((list) => list.filter((t) => t.id !== id));
  }

  /** Keeps a toast on screen while it is hovered or focused (WCAG 2.2.1 timing adjustable). */
  pause(id: number): void {
    this.clearTimer(id);
  }

  resume(id: number): void {
    const toast = this.items().find((t) => t.id === id);
    if (toast && !this.timers.has(id)) this.startTimer(toast);
  }

  private startTimer(toast: Toast): void {
    this.timers.set(
      toast.id,
      setTimeout(() => {
        this.dismiss(toast.id);
      }, DURATION_MS[toast.kind]),
    );
  }

  private clearTimer(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
  }
}
