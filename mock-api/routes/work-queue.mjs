// @ts-check
/** @import { Application } from 'express' */
/** @import { Database } from '../db.js' */

/**
 * @param {Application} app
 * @param {() => Database} getDb live database state
 */
export function registerWorkQueueRoutes(app, getDb) {
  // Tab counters for the dashboard. Registered before the json-server router,
  // otherwise "counts" is treated as an item id.
  app.get('/api/work-queue/counts', (_req, res) => {
    const counts = { assigned: 0, pendingReview: 0, referrals: 0 };
    for (const item of getDb()['work-queue']) {
      if (item.queue === 'assigned') counts.assigned += 1;
      else if (item.queue === 'pending-review') counts.pendingReview += 1;
      else counts.referrals += 1;
    }
    res.json(counts);
  });
}
