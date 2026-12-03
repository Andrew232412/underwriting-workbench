import { DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import {
  type ApplicationConfig,
  ErrorHandler,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  PreloadAllModules,
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withPreloading,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { provideApi } from './core/api/provide-api';
import { GlobalErrorHandler } from './core/errors/global-error-handler';
import { providePageScrolling } from './core/layout/page-scroll';
import { PageTitleStrategy } from './core/layout/page-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideRouter(
      routes,
      withComponentInputBinding(),
      // Anchors only; providePageScrolling() decides the rest (no jump to the top on filter changes).
      withInMemoryScrolling({ scrollPositionRestoration: 'disabled', anchorScrolling: 'enabled' }),
      withViewTransitions({ skipInitialTransition: true }),
      withPreloading(PreloadAllModules),
    ),
    providePageScrolling(),
    { provide: TitleStrategy, useClass: PageTitleStrategy },
    // MM/dd/yyyy is the mockup's format. No timezone override: DatePipe already reads date-only
    // strings ("2025-04-16") as local calendar dates (see docs/wiki/gotchas.md).
    { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { dateFormat: 'MM/dd/yyyy' } },
    provideApi(),
  ],
};
