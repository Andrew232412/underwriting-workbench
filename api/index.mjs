// @ts-check
// Vercel serverless function: serves every /api/* request (see the rewrite in vercel.json).
// Data lives in memory per function instance, so writes reset when the instance is recycled.
import { createMockApi } from '../mock-api/app.mjs';

export default createMockApi({ latencyMs: [150, 400] });
