/**
 * Shape of the mock database (mock-api/data/seed.json).
 * These are the API's wire types. The Angular app keeps its own DTO interfaces, like a real client would.
 */

export type IsoDate = string;
export type IsoDateTime = string;

export type Role = 'underwriter' | 'viewer';

export type LineOfBusiness =
  | 'Marine Cargo'
  | 'General Liability'
  | 'Workers Comp'
  | 'Property'
  | 'Umbrella'
  | 'D&O Liability'
  | 'Cyber Liability'
  | 'Medical Malpractice'
  | 'Environmental Liability'
  | 'Product Liability'
  | 'Professional Liability';

export type Appetite = 'High' | 'Medium' | 'Cautious';
export type AccountStatus = 'Active' | 'Under review' | 'Pending' | 'Lapsed';
export type WinnabilityLevel = 'Very Strong' | 'Strong' | 'Medium' | 'Weak';
export type AccountStage = 'submitted' | 'review' | 'quote' | 'bind' | 'issue' | 'renew';

export interface Profile {
  id: number;
  firstName: string;
  lastName: string;
  title: string;
}

export interface Account {
  id: number;
  name: string;
  accountType: string;
  primaryLine: LineOfBusiness;
  broker: string;
  underwriter: string;
  owner: string;
  accountNumber: string;
  address: { line1: string; city: string; state: string; zip: string };
  logoUrl: string | null;
  renewalDate: IsoDate;
  premium: number;
  ratedPremium: number;
  lossRatio: number;
  lossRatioTarget: number;
  premiumGrowthPct: number;
  premiumTarget: number;
  appetite: Appetite;
  status: AccountStatus;
  triageScore: number;
  winnability: WinnabilityLevel;
  stage: AccountStage;
  compliance: { id: string; label: string; complete: boolean }[];
  needsAttention: { id: string; title: string; detail: string; actionLabel: string }[];
  sectionCounts: {
    decisionSupport: number;
    riskAssessment: number;
    documentsAndCompliance: number;
  };
}

export type PolicyStatus = 'Active' | 'Pending' | 'Expired' | 'Cancelled';

export interface Policy {
  id: number;
  accountId: number;
  policyNumber: string;
  lineOfBusiness: LineOfBusiness;
  status: PolicyStatus;
  effectiveDate: IsoDate | null;
  expirationDate: IsoDate | null;
  expiringTechnicalPremium: number;
  expiringPremium: number;
  renewalToTechnical: number;
  renewalTechnicalPremium: number;
  renewalPremium: number;
  lossRatio: number | null;
}

export type WorkQueueName = 'assigned' | 'pending-review' | 'referrals';
export type WorkItemStatus = 'New' | 'Pending Review' | 'Completed';

export interface WorkQueueItem {
  id: number;
  queue: WorkQueueName;
  originator: string;
  clientName: string;
  accountId: number | null;
  line: string;
  type: string;
  status: WorkItemStatus;
  createdAt: IsoDate;
}

export interface NewsItem {
  id: number;
  title: string;
  source: string;
  publishedAt: IsoDateTime;
  impact: 'high' | 'medium' | 'low';
}

export interface PortfolioGoals {
  lossRatio: { actual: number; target: number };
  renewalRetention: { actual: number; targetMin: number; targetMax: number };
  newBusiness: { actual: number; target: number };
  annualGwp: { actual: number; target: number };
}

export interface Message {
  id: number;
  accountId: number;
  subject: string;
  from: string;
  sentAt: IsoDateTime;
  body: string;
  status: 'new' | 'read' | 'responded';
  attachmentCount: number;
}

export interface Reply {
  id: number;
  messageId: number;
  author: string;
  body: string;
  sentAt: IsoDateTime;
}

export interface Winnability {
  id: number;
  accountId: number;
  score: number;
  level: WinnabilityLevel;
  history: { label: string; score: number }[];
  position: { yourScore: number; marketAverage: number; topCompetitor: number };
  factors: { id: string; label: string; direction: 'increasing' | 'decreasing'; impact: number }[];
}

export interface Recommendation {
  id: number;
  accountId: number;
  title: string;
  rationale: string;
  status: 'open' | 'applied';
}

export interface Database {
  profile: Profile;
  'portfolio-goals': PortfolioGoals;
  accounts: Account[];
  policies: Policy[];
  'work-queue': WorkQueueItem[];
  news: NewsItem[];
  messages: Message[];
  replies: Reply[];
  winnability: Winnability[];
  recommendations: Recommendation[];
}
