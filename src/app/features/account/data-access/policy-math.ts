import type { Policy } from './models';

/** Excess layers sit on top of the primary program, so they are left out of exposure shares. */
export const EXCESS_LINES: ReadonlySet<string> = new Set(['Umbrella']);

type Premiums = Pick<
  Policy,
  | 'expiringTechnicalPremium'
  | 'expiringPremium'
  | 'renewalToTechnical'
  | 'renewalTechnicalPremium'
  | 'renewalPremium'
>;

/** Renewal vs expiring premium in percent; null for new business (nothing expiring). */
export function rateChange(
  policy: Pick<Policy, 'expiringPremium' | 'renewalPremium'>,
): number | null {
  if (policy.expiringPremium <= 0) return null;
  return (policy.renewalPremium / policy.expiringPremium - 1) * 100;
}

export interface PolicyTotals extends Premiums {
  readonly count: number;
  /** Rate change of the renewing book: Σ renewal / Σ expiring over policies that are renewing. */
  readonly rateChange: number | null;
  /** Loss ratio weighted by expiring premium. */
  readonly lossRatio: number | null;
}

export function policyTotals(policies: readonly Policy[]): PolicyTotals {
  const sum = (pick: (p: Policy) => number, items: readonly Policy[] = policies) =>
    items.reduce((total, p) => total + pick(p), 0);

  const renewing = policies.filter((p) => p.expiringPremium > 0);
  const renewingExpiring = sum((p) => p.expiringPremium, renewing);
  const withLossRatio = renewing.filter((p) => p.lossRatio !== null);
  const lossWeight = sum((p) => p.expiringPremium, withLossRatio);

  return {
    count: policies.length,
    expiringTechnicalPremium: sum((p) => p.expiringTechnicalPremium),
    expiringPremium: sum((p) => p.expiringPremium),
    renewalToTechnical: sum((p) => p.renewalToTechnical),
    renewalTechnicalPremium: sum((p) => p.renewalTechnicalPremium),
    renewalPremium: sum((p) => p.renewalPremium),
    rateChange:
      renewingExpiring > 0
        ? (sum((p) => p.renewalPremium, renewing) / renewingExpiring - 1) * 100
        : null,
    lossRatio:
      lossWeight > 0
        ? sum((p) => (p.lossRatio ?? 0) * p.expiringPremium, withLossRatio) / lossWeight
        : null,
  };
}

export interface ExposureShare {
  readonly line: string;
  readonly premium: number;
  /** Percent of the primary program's renewal premium. */
  readonly share: number;
}

/** Share of renewal premium per line of business, excluding excess layers, largest first. */
export function exposureDistribution(policies: readonly Policy[]): ExposureShare[] {
  const byLine = new Map<string, number>();
  for (const policy of policies) {
    if (EXCESS_LINES.has(policy.lineOfBusiness)) continue;
    byLine.set(
      policy.lineOfBusiness,
      (byLine.get(policy.lineOfBusiness) ?? 0) + policy.renewalPremium,
    );
  }
  const total = [...byLine.values()].reduce((a, b) => a + b, 0);
  if (total === 0) return [];
  return [...byLine.entries()]
    .map(([line, premium]) => ({ line, premium, share: (premium / total) * 100 }))
    .sort((a, b) => b.premium - a.premium);
}
