// @ts-check
/** @import { Database } from './db.js' */
/** @import { LatencyRange } from './middleware/latency.mjs' */
import jsonServer from 'json-server';
import seed from './data/seed.json' with { type: 'json' };
import { authenticate } from './middleware/auth.mjs';
import { injectFaults } from './middleware/faults.mjs';
import { parseLatency, simulateLatency } from './middleware/latency.mjs';
import { registerPolicyRoutes } from './routes/policies.mjs';
import { registerWorkQueueRoutes } from './routes/work-queue.mjs';

export const API_PREFIX = '/api';

/**
 * @typedef {object} MockApiOptions
 * @property {LatencyRange} [latencyMs] random delay per request; defaults to MOCK_LATENCY_MS or 250–700 ms
 * @property {Database} [data] initial database; defaults to a fresh copy of the seed
 */

/**
 * Builds the mock API as an Express app: json-server CRUD under /api plus custom routes,
 * mock auth with roles, artificial latency and fault injection.
 * The same app runs locally (mock-api/server.mjs) and as a Vercel function (api/index.mjs).
 * @param {MockApiOptions} [options]
 */
export function createMockApi(options = {}) {
  const app = jsonServer.create();
  const initialData = options.data ?? /** @type {Database} */ (seed);
  const router = jsonServer.router(structuredClone(initialData));
  const getDb = () => /** @type {Database} */ (router.db.getState());

  app.disable('x-powered-by');
  app.get(`${API_PREFIX}/health`, (_req, res) => {
    res.json({ status: 'ok' });
  });
  // Restores the seed: e2e tests call it before they change data, and it doubles as
  // "reset demo data" on the hosted demo. Unauthenticated on purpose; it only touches mock data.
  app.post(`${API_PREFIX}/__reset`, (_req, res) => {
    router.db.setState(structuredClone(initialData));
    res.status(204).end();
  });

  app.use(
    API_PREFIX,
    simulateLatency(options.latencyMs ?? parseLatency(process.env['MOCK_LATENCY_MS'])),
  );
  app.use(API_PREFIX, injectFaults);
  app.use(API_PREFIX, authenticate);
  app.use(API_PREFIX, jsonServer.bodyParser);

  registerWorkQueueRoutes(app, getDb);
  registerPolicyRoutes(app, getDb);

  app.use(API_PREFIX, router);
  return app;
}
