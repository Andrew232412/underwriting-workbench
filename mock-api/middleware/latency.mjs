// @ts-check
/** @import { RequestHandler } from 'express' */

/** @typedef {readonly [min: number, max: number]} LatencyRange */

/**
 * Reads `MOCK_LATENCY_MS` as "min,max" (default "250,700"; "0" disables the delay).
 * @param {string | undefined} raw
 * @returns {LatencyRange}
 */
export function parseLatency(raw = '250,700') {
  const [min = 0, max = min] = raw.split(',').map((part) => Number(part.trim()));
  if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < min) {
    throw new Error(`MOCK_LATENCY_MS must be "min,max" in milliseconds, got "${raw}"`);
  }
  return [min, max];
}

/**
 * Adds a random delay so loading skeletons and request cancellation are visible in the UI.
 * @param {LatencyRange} range
 * @returns {RequestHandler}
 */
export function simulateLatency([min, max]) {
  if (max === 0) return (_req, _res, next) => next();
  return (_req, _res, next) => {
    setTimeout(next, min + Math.random() * (max - min));
  };
}
