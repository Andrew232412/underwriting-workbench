// @ts-check
/** @import { Server } from 'node:http' */
/** @import { AddressInfo } from 'node:net' */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createMockApi } from './app.mjs';

const UNDERWRITER = { authorization: 'Bearer mock-token.underwriter' };
const VIEWER = { authorization: 'Bearer mock-token.viewer' };

/** @type {Server} */
let server;
let baseUrl = '';

before(async () => {
  server = createMockApi({ latencyMs: [0, 0] }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${/** @type {AddressInfo} */ (server.address()).port}/api`;
});

after(() => {
  server.close();
});

/**
 * @param {string} path
 * @param {RequestInit & { headers?: Record<string, string> }} [init]
 */
function call(path, init = {}) {
  return fetch(`${baseUrl}${path}`, { ...init, headers: { ...UNDERWRITER, ...init.headers } });
}

/**
 * Response bodies are untyped JSON; callers narrow them with a JSDoc cast.
 * @param {Response | Promise<Response>} response
 * @returns {Promise<unknown>}
 */
async function readJson(response) {
  /** @type {unknown} */
  const data = await (await response).json();
  return data;
}

/** @param {Record<string, unknown>} body @param {Record<string, string>} [headers] */
function postPolicy(body, headers = {}) {
  return call('/policies', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

const validPolicy = {
  accountId: 103,
  policyNumber: '31000001',
  lineOfBusiness: 'Property',
  status: 'Pending',
  effectiveDate: '2027-01-01',
  expirationDate: '2028-01-01',
  expiringTechnicalPremium: 0,
  expiringPremium: 0,
  renewalToTechnical: 60_000,
  renewalTechnicalPremium: 62_000,
  renewalPremium: 64_500,
  lossRatio: null,
};

describe('mock API', () => {
  it('serves health without a token but rejects data requests without one', async () => {
    assert.equal((await fetch(`${baseUrl}/health`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/accounts`)).status, 401);
  });

  it('paginates, sorts and reports the total in X-Total-Count', async () => {
    const res = await call('/accounts?_page=1&_limit=5&_sort=premium&_order=desc');
    const rows = /** @type {{ premium: number }[]} */ (await readJson(res));
    assert.equal(rows.length, 5);
    assert.equal(res.headers.get('x-total-count'), '40');
    assert.deepEqual(
      rows.map((r) => r.premium),
      [...rows.map((r) => r.premium)].sort((a, b) => b - a),
    );
  });

  it('counts open work items per queue, matching the mockup tabs', async () => {
    const res = await call('/work-queue/counts');
    assert.deepEqual(await readJson(res), { assigned: 12, pendingReview: 8, referrals: 3 });
  });

  it('stops counting a work item once it is completed', async () => {
    const assigned = /** @type {{ id: number; status: string }[]} */ (
      await readJson(call('/work-queue?queue=assigned'))
    );
    const open = assigned.find((item) => item.status !== 'Completed');
    assert.ok(open);
    await call(`/work-queue/${open.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'Completed' }),
    });

    const counts = /** @type {{ assigned: number }} */ (await readJson(call('/work-queue/counts')));
    assert.equal(counts.assigned, 11);
    await call('/__reset', { method: 'POST' });
  });

  it('checks policy number uniqueness, ignoring the policy being edited', async () => {
    /** @param {string} query */
    const isUnique = async (query) =>
      /** @type {{ unique: boolean }} */ (await readJson(call(`/policies/check-unique?${query}`)))
        .unique;
    assert.equal(await isUnique('policyNumber=17030212'), false);
    assert.equal(await isUnique('policyNumber=99999999'), true);
    assert.equal(await isUnique('policyNumber=17030212&excludeId=5001'), true);
    assert.equal((await call('/policies/check-unique')).status, 400);
  });

  it('rejects invalid and duplicate policies, creates valid ones', async () => {
    const invalid = await postPolicy({
      ...validPolicy,
      policyNumber: 'PL-1',
      expirationDate: '2026-01-01',
    });
    assert.equal(invalid.status, 422);
    const { errors } = /** @type {{ errors: Record<string, string> }} */ (await readJson(invalid));
    assert.ok(errors['policyNumber'] && errors['expirationDate']);

    assert.equal((await postPolicy({ ...validPolicy, policyNumber: '17030212' })).status, 409);

    const created = await postPolicy(validPolicy);
    assert.equal(created.status, 201);
    assert.equal(typeof (/** @type {{ id: unknown }} */ (await readJson(created)).id), 'number');
  });

  it('keeps viewers read-only', async () => {
    assert.equal((await call('/accounts/103', { headers: VIEWER })).status, 200);
    assert.equal(
      (await postPolicy({ ...validPolicy, policyNumber: '31000002' }, VIEWER)).status,
      403,
    );
  });

  it('resets the data to the seed', async () => {
    await postPolicy({ ...validPolicy, policyNumber: '31000009' });
    assert.equal((await fetch(`${baseUrl}/__reset`, { method: 'POST' })).status, 204);
    const res = await call('/policies/check-unique?policyNumber=31000009');
    assert.equal(/** @type {{ unique: boolean }} */ (await readJson(res)).unique, true);
  });

  it('fails on demand through X-Mock-Fail', async () => {
    assert.equal(
      (await call('/accounts/103', { headers: { 'x-mock-fail': 'writes' } })).status,
      200,
    );
    assert.equal(
      (await postPolicy({ ...validPolicy, policyNumber: '31000003' }, { 'x-mock-fail': 'writes' }))
        .status,
      500,
    );
    assert.equal((await call('/accounts/103', { headers: { 'x-mock-fail': 'all' } })).status, 500);
  });
});
