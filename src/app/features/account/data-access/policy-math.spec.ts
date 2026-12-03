import type { Policy } from './models';
import { exposureDistribution, policyTotals, rateChange } from './policy-math';

/** Maritime Logistics Corp, as in the account mockup. */
const maritime: Policy[] = [
  policy(1, 'Marine Cargo', [587_500, 605_000, 610_000, 620_000, 625_000], 22),
  policy(2, 'General Liability', [160_000, 165_000, 170_000, 172_500, 175_000], 55),
  policy(3, 'Workers Comp', [0, 0, 73_500, 75_000, 75_000], null),
  policy(4, 'Umbrella', [245_000, 250_000, 267_500, 270_000, 275_000], 78),
];

function policy(
  id: number,
  lineOfBusiness: string,
  [
    expiringTechnicalPremium,
    expiringPremium,
    renewalToTechnical,
    renewalTechnicalPremium,
    renewalPremium,
  ]: number[],
  lossRatio: number | null,
): Policy {
  return {
    id,
    accountId: 103,
    policyNumber: String(1_000_000 + id),
    lineOfBusiness,
    status: expiringPremium ? 'Active' : 'Pending',
    effectiveDate: null,
    expirationDate: null,
    expiringTechnicalPremium: expiringTechnicalPremium ?? 0,
    expiringPremium: expiringPremium ?? 0,
    renewalToTechnical: renewalToTechnical ?? 0,
    renewalTechnicalPremium: renewalTechnicalPremium ?? 0,
    renewalPremium: renewalPremium ?? 0,
    lossRatio,
  };
}

describe('policy math', () => {
  it('computes rate change per policy and none for new business', () => {
    expect(rateChange(maritime[0]!)).toBeCloseTo(3.3, 1);
    expect(rateChange(maritime[1]!)).toBeCloseTo(6.1, 1);
    expect(rateChange(maritime[2]!)).toBeNull();
  });

  it('totals the columns exactly as the mockup does', () => {
    const totals = policyTotals(maritime);

    expect(totals).toMatchObject({
      count: 4,
      expiringTechnicalPremium: 992_500,
      expiringPremium: 1_020_000,
      renewalToTechnical: 1_121_000,
      renewalTechnicalPremium: 1_137_500,
      renewalPremium: 1_150_000,
    });
  });

  it('derives the total rate change and loss ratio with stated formulas', () => {
    const totals = policyTotals(maritime);

    // Renewing book only: (625 + 175 + 275) / (605 + 165 + 250) - 1
    expect(totals.rateChange).toBeCloseTo(5.39, 2);
    // Weighted by expiring premium: (22·605 + 55·165 + 78·250) / 1020
    expect(totals.lossRatio).toBeCloseTo(41.06, 2);
  });

  it('reproduces the mockup exposure split by leaving the umbrella layer out', () => {
    const shares = exposureDistribution(maritime).map((s) => [s.line, Number(s.share.toFixed(1))]);

    expect(shares).toEqual([
      ['Marine Cargo', 71.4],
      ['General Liability', 20],
      ['Workers Comp', 8.6],
    ]);
  });

  it('handles an account without policies', () => {
    expect(policyTotals([])).toMatchObject({ count: 0, rateChange: null, lossRatio: null });
    expect(exposureDistribution([])).toEqual([]);
  });
});
