// @ts-check
/** @import { Application, RequestHandler } from 'express' */
/** @import { Database, LineOfBusiness, PolicyStatus } from '../db.js' */

/** @type {readonly LineOfBusiness[]} */
export const LINES_OF_BUSINESS = [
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

/** @type {readonly PolicyStatus[]} */
const POLICY_STATUSES = ['Active', 'Pending', 'Expired', 'Cancelled'];

export const POLICY_NUMBER_PATTERN = /^\d{7,8}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONEY_FIELDS = /** @type {const} */ ([
  'expiringTechnicalPremium',
  'expiringPremium',
  'renewalToTechnical',
  'renewalTechnicalPremium',
  'renewalPremium',
]);

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {Database} db
 * @param {string} policyNumber
 * @param {number | undefined} excludeId
 */
function isPolicyNumberTaken(db, policyNumber, excludeId) {
  return db.policies.some((p) => p.policyNumber === policyNumber && p.id !== excludeId);
}

/**
 * Validates a policy payload. Full validation on create; only the provided fields on update.
 * @param {Record<string, unknown>} body
 * @param {Database} db
 * @param {{ partial: boolean }} options
 * @returns {Record<string, string>} field -> message
 */
export function validatePolicy(body, db, { partial }) {
  /** @type {Record<string, string>} */
  const errors = {};
  /** @param {string} field */
  const present = (field) => body[field] !== undefined;
  /** @param {string} field */
  const required = (field) => !partial || present(field);

  if (required('accountId') && !db.accounts.some((a) => a.id === body['accountId'])) {
    errors['accountId'] = 'Unknown account.';
  }
  if (required('policyNumber')) {
    const value = body['policyNumber'];
    if (typeof value !== 'string' || !POLICY_NUMBER_PATTERN.test(value)) {
      errors['policyNumber'] = 'Policy number must be 7 or 8 digits.';
    }
  }
  if (
    required('lineOfBusiness') &&
    !LINES_OF_BUSINESS.includes(/** @type {LineOfBusiness} */ (body['lineOfBusiness']))
  ) {
    errors['lineOfBusiness'] = 'Unknown line of business.';
  }
  if (
    required('status') &&
    !POLICY_STATUSES.includes(/** @type {PolicyStatus} */ (body['status']))
  ) {
    errors['status'] = 'Unknown status.';
  }
  for (const field of MONEY_FIELDS) {
    if (
      required(field) &&
      (typeof body[field] !== 'number' || /** @type {number} */ (body[field]) < 0)
    ) {
      errors[field] = 'Must be a non-negative number.';
    }
  }
  if (
    required('renewalPremium') &&
    typeof body['renewalPremium'] === 'number' &&
    body['renewalPremium'] <= 0
  ) {
    errors['renewalPremium'] = 'Renewal premium must be greater than 0.';
  }
  for (const field of ['effectiveDate', 'expirationDate']) {
    const value = body[field];
    if (present(field) && value !== null && (typeof value !== 'string' || !ISO_DATE.test(value))) {
      errors[field] = 'Use YYYY-MM-DD.';
    }
  }
  const { effectiveDate, expirationDate } = body;
  if (
    typeof effectiveDate === 'string' &&
    typeof expirationDate === 'string' &&
    expirationDate <= effectiveDate
  ) {
    errors['expirationDate'] = 'Expiration must be after the effective date.';
  }
  return errors;
}

/**
 * @param {Application} app
 * @param {() => Database} getDb live database state
 */
export function registerPolicyRoutes(app, getDb) {
  // Registered before the json-server router, otherwise "check-unique" is treated as an id.
  app.get('/api/policies/check-unique', (req, res) => {
    const policyNumber =
      typeof req.query['policyNumber'] === 'string' ? req.query['policyNumber'].trim() : '';
    const rawExclude = req.query['excludeId'];
    const excludeId =
      typeof rawExclude === 'string' && rawExclude !== '' ? Number(rawExclude) : undefined;
    if (!policyNumber) {
      res.status(400).json({ message: 'Query parameter "policyNumber" is required.' });
      return;
    }
    res.json({ policyNumber, unique: !isPolicyNumberTaken(getDb(), policyNumber, excludeId) });
  });

  /** @param {{ partial: boolean }} options @returns {RequestHandler} */
  const guard = (options) => (req, res, next) => {
    const db = getDb();
    /** @type {unknown} */
    const rawBody = req.body;
    const body = isRecord(rawBody) ? rawBody : {};
    const errors = validatePolicy(body, db, options);
    if (Object.keys(errors).length > 0) {
      res.status(422).json({ message: 'Validation failed.', errors });
      return;
    }
    const id = req.params['id'] ? Number(req.params['id']) : undefined;
    if (
      typeof body['policyNumber'] === 'string' &&
      isPolicyNumberTaken(db, body['policyNumber'], id)
    ) {
      res.status(409).json({
        message: 'A policy with this number already exists.',
        errors: { policyNumber: 'Already in use.' },
      });
      return;
    }
    next();
  };

  app.post('/api/policies', guard({ partial: false }));
  app.put('/api/policies/:id', guard({ partial: false }));
  app.patch('/api/policies/:id', guard({ partial: true }));
}
