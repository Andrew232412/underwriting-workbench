/**
 * Decodes HTML entities in plain text from legacy sources ("client&#39;s" → "client's").
 * DOMParser builds an inert document (no scripts run, no resources load) and only the text is
 * kept, so the result is rendered as text, never as HTML.
 */
export function decodeHtmlEntities(text: string): string {
  if (!text.includes('&')) return text;
  const document = new DOMParser().parseFromString(text, 'text/html');
  return document.documentElement.textContent ?? '';
}
