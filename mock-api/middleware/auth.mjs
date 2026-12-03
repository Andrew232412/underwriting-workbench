// @ts-check
/** @import { RequestHandler } from 'express' */
/** @import { Role } from '../db.js' */

const TOKEN_PATTERN = /^Bearer mock-token\.(underwriter|viewer)$/;
const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Mock authentication and role check.
 * The client sends `Authorization: Bearer mock-token.<role>`. Viewers are read-only, so RBAC
 * is enforced here as well as in the UI.
 * @type {RequestHandler}
 */
export const authenticate = (req, res, next) => {
  if (req.method === 'OPTIONS') return next();

  const match = TOKEN_PATTERN.exec(req.header('authorization') ?? '');
  if (!match) {
    res.status(401).json({ message: 'Missing or invalid authorization token.' });
    return;
  }

  const role = /** @type {Role} */ (match[1]);
  res.locals['role'] = role;

  if (role === 'viewer' && !READ_METHODS.has(req.method)) {
    res.status(403).json({ message: 'Your role has read-only access.' });
    return;
  }
  next();
};
