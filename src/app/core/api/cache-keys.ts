/**
 * ApiCache keys read in more than one place. A mutation invalidates the same constant every reader
 * uses, so a typo can't leave one of them stale.
 */
export const CACHE_KEYS = {
  /** Open work items per queue: the header's "N open tasks" and the dashboard's tab badges. */
  workQueueCounts: '/work-queue/counts',
} as const;
