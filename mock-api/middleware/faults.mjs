// @ts-check
/** @import { RequestHandler } from 'express' */

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Fault injection for demos and tests.
 * `X-Mock-Fail: writes` fails mutating requests, `X-Mock-Fail: all` fails every request.
 * The UI exposes this as a "Simulate API errors" switch to show optimistic-update rollback.
 * @type {RequestHandler}
 */
export const injectFaults = (req, res, next) => {
  const mode = req.header('x-mock-fail');
  const isWrite = !READ_METHODS.has(req.method);
  if (mode === 'all' || (mode === 'writes' && isWrite)) {
    res.status(500).json({ message: 'Simulated server error.' });
    return;
  }
  next();
};
