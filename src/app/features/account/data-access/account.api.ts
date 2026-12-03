import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { type Observable, map } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api-base-url';
import { ApiCache } from '../../../core/api/api-cache';
import { SKIP_ERROR_TOAST } from '../../../core/errors/error.interceptor';
import { decodeHtmlEntities } from '../../../shared/util/html-entities';
import type { Account, Message, Policy, Recommendation, Winnability } from './models';

type WithAccountId<T> = T & { accountId: number };

const ACCOUNT_TTL_MS = 2 * 60_000;

@Service()
export class AccountApi {
  private readonly http = inject(HttpClient);
  private readonly cache = inject(ApiCache);
  private readonly baseUrl = inject(API_BASE_URL);

  /**
   * Cached: the route resolver, the title resolver and the page share one request.
   * No generic toast: the resolver turns a 404 into the not-found page and reports other errors.
   */
  account(id: number): Observable<Account> {
    return this.cache.get(
      `/accounts/${id}`,
      () =>
        this.http.get<Account>(`${this.baseUrl}/accounts/${id}`, {
          context: new HttpContext().set(SKIP_ERROR_TOAST, true),
        }),
      ACCOUNT_TTL_MS,
    );
  }

  policies(accountId: number): Observable<Policy[]> {
    return this.http.get<Policy[]>(`${this.baseUrl}/policies`, { params: byAccount(accountId) });
  }

  winnability(accountId: number): Observable<Winnability> {
    return this.http
      .get<WithAccountId<Winnability>[]>(`${this.baseUrl}/winnability`, {
        params: byAccount(accountId),
      })
      .pipe(
        map(([first]) => {
          if (!first) throw new Error(`No winnability data for account ${accountId}`);
          return first;
        }),
      );
  }

  recommendations(accountId: number): Observable<Recommendation[]> {
    return this.http.get<Recommendation[]>(`${this.baseUrl}/recommendations`, {
      params: byAccount(accountId),
    });
  }

  /** The store reports failures itself (with "reverted"), so no generic toast. */
  updateRecommendation(id: number, status: Recommendation['status']): Observable<Recommendation> {
    return this.http.patch<Recommendation>(
      `${this.baseUrl}/recommendations/${id}`,
      { status },
      { context: new HttpContext().set(SKIP_ERROR_TOAST, true) },
    );
  }

  messages(accountId: number): Observable<Message[]> {
    const params = byAccount(accountId).set('_sort', 'sentAt').set('_order', 'desc');
    return this.http
      .get<Message[]>(`${this.baseUrl}/messages`, { params })
      .pipe(map((messages) => messages.map(toMessage)));
  }
}

function byAccount(accountId: number): HttpParams {
  return new HttpParams().set('accountId', accountId);
}

/** Legacy mail imports store HTML entities ("client&#39;s"); the UI gets plain text. */
function toMessage(dto: Message): Message {
  return { ...dto, subject: decodeHtmlEntities(dto.subject), body: decodeHtmlEntities(dto.body) };
}
