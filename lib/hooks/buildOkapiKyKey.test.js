import { buildOkapiKyKey } from './buildOkapiKyKey';

describe('buildOkapiKyKey', () => {
  const namespace = '@folio/sources';
  const api = '/api/sources';

  it('should return the API prefix when no id or params are provided', () => {
    const key = buildOkapiKyKey({ namespace, api });

    expect(key).toEqual([namespace, api]);
  });

  it('should return the list query prefix when id is null', () => {
    const key = buildOkapiKyKey({ namespace, api, id: null });

    expect(key).toEqual([namespace, api, null]);
  });

  it('should return the detail query prefix when id is provided', () => {
    const id = '123';

    const key = buildOkapiKyKey({ namespace, api, id });

    expect(key).toEqual([namespace, api, id]);
  });

  it('should include params in the list query key', () => {
    const params = { limit: 10, offset: 5 };

    const key = buildOkapiKyKey({ namespace, api, params });

    expect(key).toEqual([namespace, api, null, params]);
  });

  it('should include id and params in the detail query key', () => {
    const id = '123';
    const params = { lang: 'en' };

    const key = buildOkapiKyKey({ namespace, api, id, params });

    expect(key).toEqual([namespace, api, id, params]);
  });
});
