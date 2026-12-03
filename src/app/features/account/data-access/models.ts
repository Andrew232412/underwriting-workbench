import type { WinnabilityLevel } from '../../../shared/ui/winnability-meter/winnability-meter';

export type AccountStage = 'submitted' | 'review' | 'quote' | 'bind' | 'issue' | 'renew';
export type PolicyStatus = 'Active' | 'Pending' | 'Expired' | 'Cancelled';
export type MessageStatus = 'new' | 'read' | 'responded';

export interface Account {
  readonly id: number;
  readonly name: string;
  readonly accountType: string;
  readonly primaryLine: string;
  readonly broker: string;
  readonly underwriter: string;
  readonly accountNumber: string;
  readonly address: {
    readonly line1: string;
    readonly city: string;
    readonly state: string;
    readonly zip: string;
  };
  readonly logoUrl: string | null;
  readonly lossRatio: number;
  readonly lossRatioTarget: number;
  readonly premium: number;
  readonly premiumGrowthPct: number;
  readonly premiumTarget: number;
  readonly winnability: WinnabilityLevel;
  readonly stage: AccountStage;
  readonly compliance: readonly {
    readonly id: string;
    readonly label: string;
    readonly complete: boolean;
  }[];
  readonly needsAttention: readonly {
    readonly id: string;
    readonly title: string;
    readonly detail: string;
    readonly actionLabel: string;
  }[];
  readonly sectionCounts: {
    readonly decisionSupport: number;
    readonly riskAssessment: number;
    readonly documentsAndCompliance: number;
  };
}

export interface Policy {
  readonly id: number;
  readonly accountId: number;
  readonly policyNumber: string;
  readonly lineOfBusiness: string;
  readonly status: PolicyStatus;
  readonly effectiveDate: string | null;
  readonly expirationDate: string | null;
  readonly expiringTechnicalPremium: number;
  readonly expiringPremium: number;
  readonly renewalToTechnical: number;
  readonly renewalTechnicalPremium: number;
  readonly renewalPremium: number;
  readonly lossRatio: number | null;
}

/** Editable fields of a policy (what the form sends). */
export type PolicyDraft = Omit<Policy, 'id' | 'accountId'>;

export const LINES_OF_BUSINESS: readonly string[] = [
  'Marine Cargo',
  'General Liability',
  'Workers Comp',
  'Property',
  'Umbrella',
  'D&O Liability',
  'Cyber Liability',
  'Medical Malpractice',
  'Environmental Liability',
  'Product Liability',
  'Professional Liability',
];

export const POLICY_STATUSES: readonly PolicyStatus[] = [
  'Active',
  'Pending',
  'Expired',
  'Cancelled',
];

export interface WinnabilityFactor {
  readonly id: string;
  readonly label: string;
  readonly direction: 'increasing' | 'decreasing';
  readonly impact: number;
}

export interface Winnability {
  readonly score: number;
  readonly level: WinnabilityLevel;
  readonly history: readonly { readonly label: string; readonly score: number }[];
  readonly position: {
    readonly yourScore: number;
    readonly marketAverage: number;
    readonly topCompetitor: number;
  };
  readonly factors: readonly WinnabilityFactor[];
}

export interface Recommendation {
  readonly id: number;
  readonly title: string;
  readonly rationale: string;
  readonly status: 'open' | 'applied';
}

export interface Message {
  readonly id: number;
  readonly subject: string;
  readonly from: string;
  readonly sentAt: string;
  readonly body: string;
  readonly status: MessageStatus;
  readonly attachmentCount: number;
}
