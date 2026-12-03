import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { type Observable, map, tap } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api-base-url';
import { ApiCache } from '../../../core/api/api-cache';
import { CACHE_KEYS } from '../../../core/api/cache-keys';
import { SKIP_ERROR_TOAST } from '../../../core/errors/error.interceptor';
import { type AccountsQuery, toHttpParams } from './accounts-query';
import type {
  AccountRow,
  NewsItem,
  Page,
  PortfolioGoals,
  WorkItem,
  WorkItemStatus,
  WorkQueueCounts,
  WorkQueueName,
} from './models';

// Wire formats. Kept private to this file: the rest of the feature uses domain models only.
interface WorkQueueCountsDto {
  assigned: number;
  pendingReview: number;
  referrals: number;
}
type WorkItemDto = WorkItem & { queue: WorkQueueName };
type AccountDto = AccountRow & Record<string, unknown>;

const REFERENCE_TTL_MS = 5 * 60_000;

@Service()
export class DashboardApi {
  private readonly http = inject(HttpClient);
  private readonly cache = inject(ApiCache);
  private readonly baseUrl = inject(API_BASE_URL);

  workQueue(queue: WorkQueueName): Observable<WorkItem[]> {
    // Server order (as in the mockup); the widget has no sort controls.
    const params = new HttpParams().set('queue', queue);
    return this.http
      .get<WorkItemDto[]>(`${this.baseUrl}/work-queue`, { params })
      .pipe(map((items) => items.map(toWorkItem)));
  }

  /** Open items per queue; emits again whenever a status change invalidates the counts. */
  workQueueCounts(): Observable<WorkQueueCounts> {
    return this.cache
      .watch(CACHE_KEYS.workQueueCounts, () =>
        this.http.get<WorkQueueCountsDto>(`${this.baseUrl}/work-queue/counts`),
      )
      .pipe(
        map((dto) => ({
          assigned: dto.assigned,
          'pending-review': dto.pendingReview,
          referrals: dto.referrals,
        })),
      );
  }

  /**
   * A status change can open or close an item, so the counts (header and tab badges) are
   * invalidated once it succeeds. The store reports failures itself ("...reverted"), so the
   * generic toast is skipped.
   */
  updateWorkItemStatus(id: number, status: WorkItemStatus): Observable<WorkItem> {
    return this.http
      .patch<WorkItemDto>(
        `${this.baseUrl}/work-queue/${id}`,
        { status },
        { context: new HttpContext().set(SKIP_ERROR_TOAST, true) },
      )
      .pipe(
        map(toWorkItem),
        tap(() => this.cache.invalidate(CACHE_KEYS.workQueueCounts)),
      );
  }

  portfolioGoals(): Observable<PortfolioGoals> {
    return this.cache.get(
      '/portfolio-goals',
      () => this.http.get<PortfolioGoals>(`${this.baseUrl}/portfolio-goals`),
      REFERENCE_TTL_MS,
    );
  }

  news(limit = 5): Observable<NewsItem[]> {
    const params = new HttpParams()
      .set('_sort', 'publishedAt')
      .set('_order', 'desc')
      .set('_limit', limit);
    return this.cache.get(
      `/news?limit=${limit}`,
      () => this.http.get<NewsItem[]>(`${this.baseUrl}/news`, { params }),
      REFERENCE_TTL_MS,
    );
  }

  /** One page of accounts; the total comes from json-server's X-Total-Count header. */
  accounts(query: AccountsQuery): Observable<Page<AccountRow>> {
    return this.http
      .get<AccountDto[]>(`${this.baseUrl}/accounts`, {
        params: toHttpParams(query),
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const items = (response.body ?? []).map(toAccountRow);
          const total = Number(response.headers.get('X-Total-Count') ?? items.length);
          return { items, total };
        }),
      );
  }
}

function toWorkItem(dto: WorkItemDto): WorkItem {
  return {
    id: dto.id,
    originator: dto.originator,
    clientName: dto.clientName,
    accountId: dto.accountId,
    line: dto.line,
    type: dto.type,
    status: dto.status,
    createdAt: dto.createdAt,
  };
}

function toAccountRow(dto: AccountDto): AccountRow {
  return {
    id: dto.id,
    name: dto.name,
    accountType: dto.accountType,
    primaryLine: dto.primaryLine,
    broker: dto.broker,
    renewalDate: dto.renewalDate,
    premium: dto.premium,
    ratedPremium: dto.ratedPremium,
    lossRatio: dto.lossRatio,
    appetite: dto.appetite,
    status: dto.status,
    triageScore: dto.triageScore,
    winnability: dto.winnability,
  };
}
