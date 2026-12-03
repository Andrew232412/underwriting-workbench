import type { WinnabilityLevel } from '../../../shared/ui/winnability-meter/winnability-meter';

export type WorkQueueName = 'assigned' | 'pending-review' | 'referrals';
export type WorkItemStatus = 'New' | 'Pending Review' | 'Completed';

export interface WorkItem {
  readonly id: number;
  readonly originator: string;
  readonly clientName: string;
  readonly accountId: number | null;
  readonly line: string;
  readonly type: string;
  readonly status: WorkItemStatus;
  readonly createdAt: string;
}

export type WorkQueueCounts = Readonly<Record<WorkQueueName, number>>;

export interface GoalProgress {
  readonly actual: number;
  readonly target: number;
}

export interface PortfolioGoals {
  readonly lossRatio: GoalProgress;
  readonly renewalRetention: {
    readonly actual: number;
    readonly targetMin: number;
    readonly targetMax: number;
  };
  readonly newBusiness: GoalProgress;
  readonly annualGwp: GoalProgress;
}

export interface NewsItem {
  readonly id: number;
  readonly title: string;
  readonly source: string;
  readonly publishedAt: string;
  readonly impact: 'high' | 'medium' | 'low';
}

export type AccountStatus = 'Active' | 'Under review' | 'Pending' | 'Lapsed';
export type Appetite = 'High' | 'Medium' | 'Cautious';

export interface AccountRow {
  readonly id: number;
  readonly name: string;
  readonly accountType: string;
  readonly primaryLine: string;
  readonly broker: string;
  readonly renewalDate: string;
  readonly premium: number;
  readonly ratedPremium: number;
  readonly lossRatio: number;
  readonly appetite: Appetite;
  readonly status: AccountStatus;
  readonly triageScore: number;
  readonly winnability: WinnabilityLevel;
}

export interface Page<T> {
  readonly items: readonly T[];
  readonly total: number;
}
