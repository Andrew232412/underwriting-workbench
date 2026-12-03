// @ts-check
/**
 * Deterministic seed generator: `npm run seed` rewrites mock-api/data/seed.json.
 *
 * The first records reproduce the mockups exactly (NAMEX, Alliance, Maritime, GreenField and
 * the Maritime account page). Everything else is generated with a fixed faker seed, so the
 * output is identical on every run and the diff of seed.json stays reviewable.
 */
/** @import { Account, Database, LineOfBusiness, Message, Policy, Recommendation, Winnability, WinnabilityLevel, WorkQueueItem } from '../db.js' */
import { faker } from '@faker-js/faker';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

faker.seed(20261203);
faker.setDefaultRefDate('2026-12-01T09:00:00Z');

const OUTPUT = path.join(import.meta.dirname, 'seed.json');
const CURRENT_USER = 'Arthur Reed';
const BROKERS = [
  'Willis Towers',
  'Aon Risk',
  'Marsh McLennan',
  'Gallagher',
  'Lockton',
  'Hub International',
];
const UNDERWRITERS = ['Kate Johnson', 'Arthur Reed', 'Daniel Ortiz', 'Priya Natarajan'];
const ACCOUNT_TYPES = ['Large Enterprise', 'Mid-Market', 'Small Business', 'Public Sector'];
/** @type {LineOfBusiness[]} */
const PRIMARY_LINES = [
  'D&O Liability',
  'Medical Malpractice',
  'Marine Cargo',
  'Environmental Liability',
  'Cyber Liability',
  'Product Liability',
  'Professional Liability',
  'General Liability',
  'Property',
];

/** @param {number} value */
const roundTo = (value, step = 500) => Math.round(value / step) * step;
/** @param {Date} date */
const isoDate = (date) => date.toISOString().slice(0, 10);

/** @param {number} score @returns {WinnabilityLevel} */
function levelForScore(score) {
  if (score >= 80) return 'Very Strong';
  if (score >= 65) return 'Strong';
  if (score >= 45) return 'Medium';
  return 'Weak';
}

const COMPLIANCE_LABELS = [
  'KYC verification',
  'Required Documentation',
  'Regulatory approval',
  'Financial Verification',
];

/** @param {boolean[]} done */
const compliance = (done) =>
  COMPLIANCE_LABELS.map((label, i) => ({ id: `c${i + 1}`, label, complete: done[i] ?? false }));

// ---------------------------------------------------------------------------------------------
// Accounts from the mockups
// ---------------------------------------------------------------------------------------------

/** @type {Account[]} */
const mockupAccounts = [
  {
    id: 101,
    name: 'NAMEX Tech Solutions',
    accountType: 'Large Enterprise',
    primaryLine: 'D&O Liability',
    broker: 'Willis Towers',
    underwriter: 'Arthur Reed',
    owner: CURRENT_USER,
    accountNumber: '51207',
    address: { line1: '1200 Innovation Way', city: 'Austin', state: 'TX', zip: '78701' },
    logoUrl: null,
    renewalDate: '2025-04-16',
    premium: 2_300_000,
    ratedPremium: 2_800_000,
    lossRatio: 32,
    lossRatioTarget: 45,
    premiumGrowthPct: 8.1,
    premiumTarget: 2_600_000,
    appetite: 'High',
    status: 'Active',
    triageScore: 180,
    winnability: 'Very Strong',
    stage: 'renew',
    compliance: compliance([true, true, true, true]),
    needsAttention: [],
    sectionCounts: { decisionSupport: 4, riskAssessment: 3, documentsAndCompliance: 1 },
  },
  {
    id: 102,
    name: 'Alliance Healthcare Systems',
    accountType: 'Mid-Market',
    primaryLine: 'Medical Malpractice',
    broker: 'Aon Risk',
    underwriter: 'Kate Johnson',
    owner: CURRENT_USER,
    accountNumber: '48861',
    address: { line1: '77 Medical Center Dr', city: 'Denver', state: 'CO', zip: '80204' },
    logoUrl: null,
    renewalDate: '2025-06-30',
    premium: 1_700_000,
    ratedPremium: 1_900_000,
    lossRatio: 38,
    lossRatioTarget: 40,
    premiumGrowthPct: 4.6,
    premiumTarget: 1_850_000,
    appetite: 'Medium',
    status: 'Under review',
    triageScore: 165,
    winnability: 'Strong',
    stage: 'quote',
    compliance: compliance([true, true, false, true]),
    needsAttention: [
      {
        id: 'n1',
        title: 'Regulatory approval pending',
        detail: 'Submitted 03/02/2025',
        actionLabel: 'Review details',
      },
    ],
    sectionCounts: { decisionSupport: 4, riskAssessment: 5, documentsAndCompliance: 2 },
  },
  {
    id: 103,
    name: 'Maritime Logistics Corp',
    accountType: 'Shipping/Logistics',
    primaryLine: 'Marine Cargo',
    broker: 'Marsh McLennan',
    underwriter: 'Kate Johnson',
    owner: CURRENT_USER,
    accountNumber: '54383',
    address: {
      line1: '425 Harbor Boulevard, Suite 300',
      city: 'Seattle',
      state: 'WA',
      zip: '98104',
    },
    logoUrl: null,
    renewalDate: '2025-09-05',
    premium: 875_000,
    ratedPremium: 920_000,
    lossRatio: 25,
    lossRatioTarget: 42,
    premiumGrowthPct: 12.4,
    premiumTarget: 1_300_000,
    appetite: 'High',
    status: 'Active',
    triageScore: 182,
    winnability: 'Very Strong',
    stage: 'issue',
    compliance: compliance([true, true, true, true]),
    needsAttention: [
      {
        id: 'n1',
        title: 'Marine Survey Required',
        detail: 'Scheduled for 06/12/2025',
        actionLabel: 'Review details',
      },
      {
        id: 'n2',
        title: 'Loss Control Complete',
        detail: 'Last inspection: 02/15/2025',
        actionLabel: 'View report',
      },
      {
        id: 'n3',
        title: 'Claims Review Required',
        detail: '3 open claims // $245,000 TTL',
        actionLabel: 'View claims',
      },
    ],
    sectionCounts: { decisionSupport: 4, riskAssessment: 6, documentsAndCompliance: 2 },
  },
  {
    id: 104,
    name: 'GreenField Energy Ltd',
    accountType: 'Energy Sector',
    primaryLine: 'Environmental Liability',
    broker: 'Aon Risk',
    underwriter: 'Daniel Ortiz',
    owner: CURRENT_USER,
    accountNumber: '50912',
    address: { line1: '9 Prairie Wind Rd', city: 'Tulsa', state: 'OK', zip: '74103' },
    logoUrl: null,
    renewalDate: '2025-07-22',
    premium: 1_200_000,
    ratedPremium: 1_400_000,
    lossRatio: 67,
    lossRatioTarget: 50,
    premiumGrowthPct: -2.3,
    premiumTarget: 1_350_000,
    appetite: 'Cautious',
    status: 'Under review',
    triageScore: 158,
    winnability: 'Medium',
    stage: 'review',
    compliance: compliance([true, false, false, true]),
    needsAttention: [
      {
        id: 'n1',
        title: 'Loss ratio above target',
        detail: '67% vs 50% target',
        actionLabel: 'View history',
      },
      {
        id: 'n2',
        title: 'Site inspection overdue',
        detail: 'Due 05/30/2025',
        actionLabel: 'Schedule',
      },
    ],
    sectionCounts: { decisionSupport: 4, riskAssessment: 7, documentsAndCompliance: 3 },
  },
];

/** Accounts referenced by the mockup's work queue. */
const namedAccounts = [
  {
    id: 105,
    name: 'NorthStar Financial Group',
    accountType: 'Large Enterprise',
    primaryLine: /** @type {LineOfBusiness} */ ('D&O Liability'),
  },
  {
    id: 106,
    name: 'QuantumTech Industries',
    accountType: 'Mid-Market',
    primaryLine: /** @type {LineOfBusiness} */ ('Product Liability'),
  },
];

/**
 * @param {number} id
 * @param {{ name?: string, accountType?: string, primaryLine?: LineOfBusiness }} [preset]
 * @returns {Account}
 */
function generateAccount(id, preset = {}) {
  const premium = roundTo(faker.number.int({ min: 250_000, max: 3_500_000 }), 5_000);
  const lossRatio = faker.number.int({ min: 12, max: 82 });
  const score = faker.number.int({ min: 30, max: 92 });
  const needsAttentionCount = faker.number.int({ min: 0, max: 2 });
  return {
    id,
    name: preset.name ?? faker.company.name(),
    accountType: preset.accountType ?? faker.helpers.arrayElement(ACCOUNT_TYPES),
    primaryLine: preset.primaryLine ?? faker.helpers.arrayElement(PRIMARY_LINES),
    broker: faker.helpers.arrayElement(BROKERS),
    underwriter: faker.helpers.arrayElement(UNDERWRITERS),
    owner: CURRENT_USER,
    accountNumber: String(faker.number.int({ min: 40_000, max: 59_999 })),
    address: {
      line1: faker.location.streetAddress(),
      city: faker.location.city(),
      state: faker.location.state({ abbreviated: true }),
      zip: faker.location.zipCode('#####'),
    },
    logoUrl: null,
    renewalDate: isoDate(faker.date.between({ from: '2026-12-15', to: '2027-11-30' })),
    premium,
    ratedPremium: roundTo(premium * faker.number.float({ min: 0.95, max: 1.25 }), 5_000),
    lossRatio,
    lossRatioTarget: faker.helpers.arrayElement([40, 45, 50, 55]),
    premiumGrowthPct: faker.number.float({ min: -6, max: 18, fractionDigits: 1 }),
    premiumTarget: roundTo(premium * faker.number.float({ min: 1.02, max: 1.3 }), 5_000),
    appetite: lossRatio > 60 ? 'Cautious' : faker.helpers.arrayElement(['High', 'Medium']),
    status: faker.helpers.weightedArrayElement([
      { weight: 6, value: /** @type {const} */ ('Active') },
      { weight: 3, value: /** @type {const} */ ('Under review') },
      { weight: 1, value: /** @type {const} */ ('Pending') },
    ]),
    triageScore: faker.number.int({ min: 110, max: 195 }),
    winnability: levelForScore(score),
    stage: faker.helpers.arrayElement(['submitted', 'review', 'quote', 'bind', 'issue', 'renew']),
    compliance: compliance(
      COMPLIANCE_LABELS.map(() => faker.datatype.boolean({ probability: 0.75 })),
    ),
    needsAttention: faker.helpers
      .arrayElements(
        [
          {
            title: 'Marine Survey Required',
            detail: 'Scheduled for 01/14/2027',
            actionLabel: 'Review details',
          },
          {
            title: 'Claims Review Required',
            detail: `${faker.number.int({ min: 1, max: 5 })} open claims`,
            actionLabel: 'View claims',
          },
          {
            title: 'Financial statements missing',
            detail: 'Requested 11/20/2026',
            actionLabel: 'Request again',
          },
          {
            title: 'Loss Control Complete',
            detail: 'Last inspection: 10/02/2026',
            actionLabel: 'View report',
          },
        ],
        needsAttentionCount,
      )
      .map((item, i) => ({ id: `n${i + 1}`, ...item })),
    sectionCounts: {
      decisionSupport: 4,
      riskAssessment: faker.number.int({ min: 2, max: 8 }),
      documentsAndCompliance: faker.number.int({ min: 0, max: 4 }),
    },
  };
}

const accounts = [
  ...mockupAccounts,
  ...namedAccounts.map(({ id, ...preset }) => generateAccount(id, preset)),
  ...Array.from({ length: 34 }, (_, i) => generateAccount(107 + i)),
];

// ---------------------------------------------------------------------------------------------
// Policies
// ---------------------------------------------------------------------------------------------

let nextPolicyId = 5001;
const usedPolicyNumbers = new Set();

/** @param {Omit<Policy, 'id'>} policy @returns {Policy} */
function addPolicy(policy) {
  usedPolicyNumbers.add(policy.policyNumber);
  return { id: nextPolicyId++, ...policy };
}

/** Maritime Logistics Corp, exactly as in the account mockup (Property card omitted: no table row). */
const maritimePolicies = [
  addPolicy({
    accountId: 103,
    policyNumber: '17030212',
    lineOfBusiness: 'Marine Cargo',
    status: 'Active',
    effectiveDate: '2026-06-30',
    expirationDate: '2027-06-30',
    expiringTechnicalPremium: 587_500,
    expiringPremium: 605_000,
    renewalToTechnical: 610_000,
    renewalTechnicalPremium: 620_000,
    renewalPremium: 625_000,
    lossRatio: 22,
  }),
  addPolicy({
    accountId: 103,
    policyNumber: '4631092',
    lineOfBusiness: 'General Liability',
    status: 'Active',
    effectiveDate: '2026-06-30',
    expirationDate: '2027-06-30',
    expiringTechnicalPremium: 160_000,
    expiringPremium: 165_000,
    renewalToTechnical: 170_000,
    renewalTechnicalPremium: 172_500,
    renewalPremium: 175_000,
    lossRatio: 55,
  }),
  addPolicy({
    accountId: 103,
    policyNumber: '9182371',
    lineOfBusiness: 'Workers Comp',
    status: 'Pending',
    effectiveDate: null,
    expirationDate: null,
    expiringTechnicalPremium: 0,
    expiringPremium: 0,
    renewalToTechnical: 73_500,
    renewalTechnicalPremium: 75_000,
    renewalPremium: 75_000,
    lossRatio: null,
  }),
  addPolicy({
    accountId: 103,
    policyNumber: '5274936',
    lineOfBusiness: 'Umbrella',
    status: 'Active',
    effectiveDate: '2026-03-13',
    expirationDate: '2027-03-13',
    expiringTechnicalPremium: 245_000,
    expiringPremium: 250_000,
    renewalToTechnical: 267_500,
    renewalTechnicalPremium: 270_000,
    renewalPremium: 275_000,
    lossRatio: 78,
  }),
];

function uniquePolicyNumber() {
  for (;;) {
    const candidate = String(faker.number.int({ min: 1_000_000, max: 29_999_999 }));
    if (!usedPolicyNumbers.has(candidate)) return candidate;
  }
}

/** @param {Account} account @returns {Policy[]} */
function generatePolicies(account) {
  const otherLines = /** @type {LineOfBusiness[]} */ (
    ['General Liability', 'Workers Comp', 'Property', 'Umbrella'].filter(
      (l) => l !== account.primaryLine,
    )
  );
  const lines = [
    account.primaryLine,
    ...faker.helpers.arrayElements(otherLines, { min: 1, max: 3 }),
  ];
  return lines.map((lineOfBusiness, i) => {
    const pending = i > 0 && faker.datatype.boolean({ probability: 0.15 });
    const renewalPremium = roundTo(
      i === 0 ? account.premium * 0.6 : faker.number.int({ min: 40_000, max: 400_000 }),
      500,
    );
    const expiringPremium = pending
      ? 0
      : roundTo(renewalPremium / faker.number.float({ min: 0.97, max: 1.14 }), 500);
    const effective = faker.date.between({ from: '2026-01-01', to: '2026-11-30' });
    const expiration = new Date(effective);
    expiration.setUTCFullYear(expiration.getUTCFullYear() + 1);
    return addPolicy({
      accountId: account.id,
      policyNumber: uniquePolicyNumber(),
      lineOfBusiness,
      status: pending ? 'Pending' : 'Active',
      effectiveDate: pending ? null : isoDate(effective),
      expirationDate: pending ? null : isoDate(expiration),
      expiringTechnicalPremium: pending ? 0 : roundTo(expiringPremium * 0.96, 500),
      expiringPremium,
      renewalToTechnical: roundTo(renewalPremium * 0.98, 500),
      renewalTechnicalPremium: roundTo(renewalPremium * 0.99, 500),
      renewalPremium,
      lossRatio: pending ? null : faker.number.int({ min: 8, max: 85 }),
    });
  });
}

const policies = [
  ...maritimePolicies,
  ...accounts.filter((a) => a.id !== 103).flatMap(generatePolicies),
];

// ---------------------------------------------------------------------------------------------
// Work queue: 16 assigned, 12 of them open (first 6 rows as in the mockup), 8 pending review,
// 3 referrals. The tab badges and "You have 12 open tasks" count open items, as the mockup does.
// ---------------------------------------------------------------------------------------------

/** @type {Omit<WorkQueueItem, 'id'>[]} */
const mockupWorkItems = [
  {
    queue: 'assigned',
    originator: 'Sam Masters',
    clientName: 'NAMEX Tech Solutions',
    accountId: 101,
    line: 'Cyber Liability',
    type: 'Underwriter Referral',
    status: 'New',
    createdAt: '2025-04-16',
  },
  {
    queue: 'assigned',
    originator: 'Annalise Willis',
    clientName: 'Maritime Logistics Corp',
    accountId: 103,
    line: 'Marine Cargo',
    type: 'Underwriter Referral',
    status: 'New',
    createdAt: '2025-04-20',
  },
  {
    queue: 'assigned',
    originator: 'Patrick Devenport',
    clientName: 'GreenField Energy Ltd',
    accountId: 104,
    line: 'Environmental',
    type: 'Loss Control Request',
    status: 'New',
    createdAt: '2025-04-16',
  },
  {
    queue: 'assigned',
    originator: 'Ana Killian',
    clientName: 'NorthStar Financial Group',
    accountId: 105,
    line: 'D&O Liability',
    type: 'Underwriter Referral',
    status: 'Pending Review',
    createdAt: '2025-04-22',
  },
  {
    queue: 'assigned',
    originator: 'Ana Killian',
    clientName: 'Alliance Healthcare Systems',
    accountId: 102,
    line: 'Medical Malpractice',
    type: 'Email',
    status: 'Completed',
    createdAt: '2025-04-28',
  },
  {
    queue: 'assigned',
    originator: CURRENT_USER,
    clientName: 'QuantumTech Industries',
    accountId: 106,
    line: 'Product Liability',
    type: 'Email',
    status: 'Completed',
    createdAt: '2025-04-20',
  },
];

const ORIGINATORS = [
  'Sam Masters',
  'Annalise Willis',
  'Patrick Devenport',
  'Ana Killian',
  'Lena Fischer',
  'Omar Haddad',
];
const WORK_TYPES = [
  'Underwriter Referral',
  'Loss Control Request',
  'Email',
  'Submission Review',
  'Endorsement Request',
];

/**
 * @param {WorkQueueItem['queue']} queue
 * @param {number} count
 * @returns {Omit<WorkQueueItem, 'id'>[]}
 */
function generateWorkItems(queue, count) {
  return Array.from({ length: count }, () => {
    const account = faker.helpers.arrayElement(accounts.slice(4));
    return {
      queue,
      originator: faker.helpers.arrayElement(ORIGINATORS),
      clientName: account.name,
      accountId: account.id,
      line: account.primaryLine,
      type: queue === 'referrals' ? 'Underwriter Referral' : faker.helpers.arrayElement(WORK_TYPES),
      status:
        queue === 'pending-review'
          ? 'Pending Review'
          : faker.helpers.arrayElement(['New', 'New', 'Pending Review', 'Completed']),
      createdAt: isoDate(faker.date.between({ from: '2025-04-01', to: '2025-04-30' })),
    };
  });
}

/**
 * Open items that bring "Assigned to me" to the mockup's 12 open tasks (the generated ones include
 * completed items). Built without faker, so the random data generated after them stays the same.
 * @returns {Omit<WorkQueueItem, 'id'>[]}
 */
function openAssignedItems() {
  /** @type {[number, string, string, WorkQueueItem['status'], string][]} */
  const rows = [
    [10, 'Lena Fischer', 'Submission Review', 'New', '2025-04-08'],
    [14, 'Omar Haddad', 'Endorsement Request', 'Pending Review', '2025-04-13'],
    [20, 'Sam Masters', 'Loss Control Request', 'New', '2025-04-18'],
    [25, 'Annalise Willis', 'Underwriter Referral', 'Pending Review', '2025-04-23'],
  ];
  return rows.map(([accountIndex, originator, type, status, createdAt]) => {
    const account = accounts[accountIndex];
    if (!account) throw new Error(`No account at index ${accountIndex}`);
    return {
      queue: /** @type {const} */ ('assigned'),
      originator,
      clientName: account.name,
      accountId: account.id,
      line: account.primaryLine,
      type,
      status,
      createdAt,
    };
  });
}

/** @type {WorkQueueItem[]} */
const workQueue = [
  ...mockupWorkItems,
  ...generateWorkItems('assigned', 6),
  ...generateWorkItems('pending-review', 8),
  ...generateWorkItems('referrals', 3),
  ...openAssignedItems(),
].map((item, i) => ({ id: i + 1, ...item }));

// ---------------------------------------------------------------------------------------------
// Dashboard widgets
// ---------------------------------------------------------------------------------------------

const news = [
  {
    id: 1,
    title: 'Rate hardening in Cyber market - +15% YoY',
    source: 'Insurance Journal',
    publishedAt: '2026-11-30T08:30:00Z',
    impact: 'high',
  },
  {
    id: 2,
    title: 'New capacity entering Marine market',
    source: 'Lloyd’s List',
    publishedAt: '2026-11-28T14:10:00Z',
    impact: 'medium',
  },
  {
    id: 3,
    title: 'Environmental regulatory changes in CA',
    source: 'Reuters',
    publishedAt: '2026-11-27T10:00:00Z',
    impact: 'low',
  },
  {
    id: 4,
    title: 'Reinsurance rates trend up',
    source: 'MarketWatch',
    publishedAt: '2026-11-25T10:00:00Z',
    impact: 'medium',
  },
  {
    id: 5,
    title: 'D&O pricing stabilises after two years of decline',
    source: 'Business Insurance',
    publishedAt: '2026-11-21T16:45:00Z',
    impact: 'low',
  },
];

const portfolioGoals = {
  lossRatio: { actual: 48.2, target: 55 },
  renewalRetention: { actual: 88, targetMin: 85, targetMax: 90 },
  newBusiness: { actual: 8_100_000, target: 12_000_000 },
  annualGwp: { actual: 28_400_000, target: 42_000_000 },
};

// ---------------------------------------------------------------------------------------------
// Account page: communication, winnability, recommendations
// ---------------------------------------------------------------------------------------------

/** @type {Omit<Message, 'id'>[]} */
const maritimeMessages = [
  {
    accountId: 103,
    subject: 'Policy Renewal - Auto Insurance 5/15/25',
    from: 'Michael Roberts',
    sentAt: '2025-04-05T09:12:00Z',
    status: 'new',
    attachmentCount: 3,
    body: "Hello Arthur, I'm reaching out regarding the upcoming auto policy renewal for Real Estate Group, LLC. The current policy expires on 6/30/2024. Would you like to review coverage options before proceeding with the renewal? I've attached the current policy details and premium breakdown for your reference.",
  },
  {
    accountId: 103,
    subject: 'New Quote Request - Workers Comp Insurance',
    from: 'Sarah Chen',
    sentAt: '2025-04-05T07:40:00Z',
    status: 'new',
    attachmentCount: 3,
    body: "Hi Arthur, Real Estate Group has expressed interest in adding workers compensation coverage to their insurance portfolio. I've completed the initial risk assessment based on their payroll and class codes; the summary is attached.",
  },
  {
    accountId: 103,
    subject: 'Fwd: New Submission - BPM Real Estate - EFF 4/1/24',
    from: 'Joshua Dunmire',
    sentAt: '2025-03-25T15:05:00Z',
    status: 'responded',
    attachmentCount: 0,
    body: 'Arthur, attached please find our submission for the above mentioned applicant. We have included loss runs for the past five years and the completed supplemental application.',
  },
  {
    accountId: 103,
    subject: 'New Business: BPM Real Estate Group, LLC',
    from: 'Isabel Kreller',
    sentAt: '2025-02-28T11:20:00Z',
    status: 'read',
    attachmentCount: 5,
    // The legacy mail import stores HTML entities; the client decodes them (see the mockup bug).
    body: 'Hello Arthur, I am pleased to present you with a submission on this client&#39;s upcoming renewal. They are looking to consolidate their property and casualty program with a single carrier.',
  },
];

const MESSAGE_SUBJECTS = [
  'Renewal questions',
  'Loss runs attached',
  'Request for updated SOV',
  'Endorsement request',
  'Claims update',
];

/** @param {Account} account @returns {Omit<Message, 'id'>[]} */
function generateMessages(account) {
  return Array.from({ length: faker.number.int({ min: 0, max: 3 }) }, () => ({
    accountId: account.id,
    subject: `${faker.helpers.arrayElement(MESSAGE_SUBJECTS)} - ${account.name}`,
    from: faker.person.fullName(),
    sentAt: faker.date.between({ from: '2026-09-01', to: '2026-11-30' }).toISOString(),
    body: `Hello Arthur, ${faker.helpers.arrayElement([
      'please find the requested documents attached.',
      'could you confirm the renewal terms by the end of the week?',
      'the insured has asked for a higher limit on the primary layer.',
      'we have updated the schedule of values following the site visit.',
    ])}`,
    status: faker.helpers.arrayElement(['new', 'read', 'responded']),
    attachmentCount: faker.number.int({ min: 0, max: 4 }),
  }));
}

const messages = [
  ...maritimeMessages,
  ...accounts.filter((a) => a.id !== 103).flatMap(generateMessages),
].map((message, i) => ({ id: i + 1, ...message }));

/** @type {Winnability} */
const maritimeWinnability = {
  id: 103,
  accountId: 103,
  score: 82,
  level: 'Very Strong',
  history: [
    { label: 'Jan', score: 58 },
    { label: 'Feb', score: 61 },
    { label: 'Mar', score: 70 },
    { label: 'Apr', score: 64 },
    { label: 'May', score: 76 },
    { label: 'Now', score: 82 },
  ],
  position: { yourScore: 82, marketAverage: 68, topCompetitor: 88 },
  factors: [
    { id: 'f1', label: 'Brokers relationship', direction: 'increasing', impact: 28 },
    { id: 'f2', label: 'Loss history', direction: 'increasing', impact: 22 },
    { id: 'f3', label: 'Industry growth', direction: 'increasing', impact: 16 },
    { id: 'f4', label: 'Multiline opportunity', direction: 'increasing', impact: 11 },
    { id: 'f5', label: 'Premium pricing', direction: 'decreasing', impact: 24 },
    { id: 'f6', label: 'Total exposure', direction: 'decreasing', impact: 18 },
    { id: 'f7', label: 'Loss ratio trend', direction: 'decreasing', impact: 13 },
    { id: 'f8', label: 'Market competition', direction: 'decreasing', impact: 5 },
  ],
};

const SCORE_BY_LEVEL = {
  'Very Strong': [80, 92],
  Strong: [65, 79],
  Medium: [45, 64],
  Weak: [25, 44],
};

/** @param {Account} account @returns {Winnability} */
function generateWinnability(account) {
  const [min, max] = SCORE_BY_LEVEL[account.winnability];
  const score = faker.number.int({ min, max });
  const history = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Now'].map((label, i, all) => ({
    label,
    score:
      i === all.length - 1
        ? score
        : faker.number.int({ min: Math.max(10, score - 25), max: Math.min(98, score + 10) }),
  }));
  const pick = () => faker.number.int({ min: 3, max: 30 });
  return {
    id: account.id,
    accountId: account.id,
    score,
    level: account.winnability,
    history,
    position: {
      yourScore: score,
      marketAverage: faker.number.int({ min: 55, max: 75 }),
      topCompetitor: faker.number.int({ min: 70, max: 95 }),
    },
    factors: [
      { id: 'f1', label: 'Brokers relationship', direction: 'increasing', impact: pick() },
      { id: 'f2', label: 'Loss history', direction: 'increasing', impact: pick() },
      { id: 'f3', label: 'Industry growth', direction: 'increasing', impact: pick() },
      { id: 'f4', label: 'Premium pricing', direction: 'decreasing', impact: pick() },
      { id: 'f5', label: 'Total exposure', direction: 'decreasing', impact: pick() },
      { id: 'f6', label: 'Market competition', direction: 'decreasing', impact: pick() },
    ],
  };
}

const winnability = [
  maritimeWinnability,
  ...accounts.filter((a) => a.id !== 103).map(generateWinnability),
];

/** @type {Omit<Recommendation, 'id'>[]} */
const maritimeRecommendations = [
  {
    accountId: 103,
    status: 'open',
    title: 'Offer 5% premium discount in exchange for 3-year commitment',
    rationale:
      'Historical win rate increases 24% with multi-year commitments. Current pricing is 12% above market average. This approach would strengthen retention while maintaining adequate profitability.',
  },
  {
    accountId: 103,
    status: 'open',
    title: 'Propose risk control services for cargo handling procedures',
    rationale:
      'Can potentially reduce loss ratio by 15-20% based on similar maritime accounts in your portfolio. Specific focus on loading/unloading operations would address the most frequent claim scenarios.',
  },
];

const RECOMMENDATION_TEMPLATES = [
  {
    title: 'Bundle umbrella coverage with the primary program',
    rationale: 'Accounts with bundled umbrella coverage renew 18% more often in this segment.',
  },
  {
    title: 'Request updated loss runs before quoting',
    rationale:
      'The latest loss runs are older than 12 months; current data would tighten the rated premium.',
  },
  {
    title: 'Offer a risk engineering visit',
    rationale: 'Similar accounts reduced claim frequency by 10-15% after a site survey.',
  },
];

/** @param {Account} account @returns {Omit<Recommendation, 'id'>[]} */
function generateRecommendations(account) {
  return faker.helpers
    .arrayElements(RECOMMENDATION_TEMPLATES, { min: 1, max: 2 })
    .map((template) => ({ accountId: account.id, status: 'open', ...template }));
}

const recommendations = [
  ...maritimeRecommendations,
  ...accounts.filter((a) => a.id !== 103).flatMap(generateRecommendations),
].map((item, i) => ({ id: i + 1, ...item }));

// ---------------------------------------------------------------------------------------------

/** @type {Database} */
const database = {
  profile: { id: 1, firstName: 'Arthur', lastName: 'Reed', title: 'Senior Underwriter' },
  'portfolio-goals': portfolioGoals,
  accounts,
  policies,
  'work-queue': workQueue,
  news: /** @type {Database['news']} */ (news),
  messages,
  replies: [],
  winnability,
  recommendations,
};

writeFileSync(OUTPUT, `${JSON.stringify(database, null, 2)}\n`);
console.warn(
  `Wrote ${path.relative(process.cwd(), OUTPUT)}: ${accounts.length} accounts, ${policies.length} policies, ` +
    `${workQueue.length} work items, ${messages.length} messages`,
);
