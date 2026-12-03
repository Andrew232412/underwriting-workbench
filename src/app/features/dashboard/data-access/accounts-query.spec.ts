import {
  DEFAULT_ACCOUNTS_QUERY,
  nextSort,
  parseAccountsQuery,
  toHttpParams,
  toUrlParams,
} from './accounts-query';

describe('accounts query <-> URL', () => {
  it('parses a full URL', () => {
    expect(
      parseAccountsQuery({
        q: ' namex ',
        status: 'Active',
        appetite: 'High',
        sort: '-premium',
        group: 'broker',
        page: '3',
      }),
    ).toEqual({
      q: 'namex',
      status: 'Active',
      appetite: 'High',
      sort: { field: 'premium', direction: 'desc' },
      group: 'broker',
      page: 3,
    });
  });

  it('falls back to defaults for invalid or hand-edited values', () => {
    expect(
      parseAccountsQuery({ status: 'Deleted', sort: '-password', group: 'x', page: '-2' }),
    ).toEqual(DEFAULT_ACCOUNTS_QUERY);
    expect(parseAccountsQuery({ page: '1.5' }).page).toBe(1);
  });

  it('round-trips and leaves defaults out of the URL', () => {
    const query = parseAccountsQuery({ sort: 'lossRatio', status: 'Under review', page: '2' });

    expect(parseAccountsQuery(toUrlParams(query))).toEqual(query);
    expect(toUrlParams(DEFAULT_ACCOUNTS_QUERY)).toEqual({
      q: null,
      status: null,
      appetite: null,
      sort: null,
      group: null,
      page: null,
    });
  });

  it('maps to json-server params, sorting by the group field first', () => {
    const params = toHttpParams({
      ...DEFAULT_ACCOUNTS_QUERY,
      q: 'marine',
      group: 'status',
      sort: { field: 'premium', direction: 'desc' },
      page: 2,
    });

    expect(params.toString()).toBe(
      '_page=2&_limit=10&q=marine&_sort=status,premium&_order=asc,desc',
    );
  });

  it('cycles header sorting asc → desc → none', () => {
    const asc = nextSort(null, 'premium');
    const desc = nextSort(asc, 'premium');

    expect(asc).toEqual({ field: 'premium', direction: 'asc' });
    expect(desc).toEqual({ field: 'premium', direction: 'desc' });
    expect(nextSort(desc, 'premium')).toBeNull();
    expect(nextSort(desc, 'name')).toEqual({ field: 'name', direction: 'asc' });
  });
});
