import { HttpErrorResponse } from '@angular/common/http';

export type AppErrorKind =
  | 'network'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'validation'
  | 'server'
  | 'unknown';

const DEFAULT_MESSAGES: Readonly<Record<AppErrorKind, string>> = {
  network: "Can't reach the server. Check your connection and try again.",
  unauthorized: 'Your session has expired. Sign in again to continue.',
  forbidden: "You don't have permission to do that.",
  'not-found': "We couldn't find what you were looking for.",
  conflict: 'This record was changed elsewhere or already exists.',
  validation: 'Some fields need your attention.',
  server: 'Something went wrong on our side. Please try again.',
  unknown: 'Something went wrong. Please try again.',
};

/** Kinds where the API's own message is specific enough to show to the user. */
const USE_SERVER_MESSAGE: ReadonlySet<AppErrorKind> = new Set([
  'forbidden',
  'conflict',
  'validation',
]);

/**
 * The only error type the UI deals with. HTTP failures are mapped once, in the error
 * interceptor, so components never inspect status codes or raw response bodies.
 */
export class AppError extends Error {
  constructor(
    readonly kind: AppErrorKind,
    readonly userMessage: string,
    readonly status: number | null = null,
    /** Field name -> message, from 400/409/422 responses. */
    readonly fieldErrors: Readonly<Record<string, string>> = {},
    options?: { cause?: unknown },
  ) {
    super(userMessage, options);
    this.name = 'AppError';
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (!(error instanceof HttpErrorResponse)) {
    return new AppError('unknown', DEFAULT_MESSAGES.unknown, null, {}, { cause: error });
  }
  const kind = kindForStatus(error.status);
  const body = readErrorBody(error.error);
  const message =
    USE_SERVER_MESSAGE.has(kind) && body.message ? body.message : DEFAULT_MESSAGES[kind];
  return new AppError(kind, message, error.status || null, body.fieldErrors, { cause: error });
}

function kindForStatus(status: number): AppErrorKind {
  if (status === 0) return 'network';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  if (status === 400 || status === 422) return 'validation';
  if (status >= 500) return 'server';
  return 'unknown';
}

function readErrorBody(body: unknown): { message?: string; fieldErrors: Record<string, string> } {
  if (typeof body !== 'object' || body === null) return { fieldErrors: {} };
  const record = body as Record<string, unknown>;
  const message = typeof record['message'] === 'string' ? record['message'] : undefined;
  const fieldErrors: Record<string, string> = {};
  const errors = record['errors'];
  if (typeof errors === 'object' && errors !== null) {
    for (const [field, value] of Object.entries(errors)) {
      if (typeof value === 'string') fieldErrors[field] = value;
    }
  }
  return { message, fieldErrors };
}
