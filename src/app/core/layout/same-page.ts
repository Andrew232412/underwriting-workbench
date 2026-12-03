/** The path part of a router URL: no query params, no fragment. */
export function pathOf(url: string): string {
  return url.replace(/[?#].*$/, '');
}

/**
 * Same path, or one path nested in the other (a page and its child routes, such as the routed
 * dialog at /accounts/103/policies/new). Focus and scroll only reset when this is false.
 */
export function isSamePage(previous: string, current: string): boolean {
  return (
    previous === current || current.startsWith(`${previous}/`) || previous.startsWith(`${current}/`)
  );
}
