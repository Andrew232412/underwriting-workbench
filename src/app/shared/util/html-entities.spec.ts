import { decodeHtmlEntities } from './html-entities';

describe('decodeHtmlEntities', () => {
  it('decodes entities from legacy mail imports', () => {
    expect(decodeHtmlEntities('this client&#39;s upcoming renewal')).toBe(
      "this client's upcoming renewal",
    );
    expect(decodeHtmlEntities('R&amp;D &lt;team&gt;')).toBe('R&D <team>');
  });

  it('returns text, never markup', () => {
    expect(decodeHtmlEntities('&lt;img src=x onerror=alert(1)&gt; <b>bold</b>')).toBe(
      '<img src=x onerror=alert(1)> bold',
    );
  });

  it('leaves plain text untouched', () => {
    expect(decodeHtmlEntities('Plain text')).toBe('Plain text');
  });
});
