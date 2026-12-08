import {
  QueryClient,
  QueryClientProvider,
  setLogger,
} from 'react-query';

import {
  renderHook,
  waitFor,
} from '@folio/jest-config-stripes/testing-library/react';
import {
  useCallout,
  useNamespace,
  useOkapiKy,
} from '@folio/stripes/core';

import { useOkapiKyQuery } from './useOkapiKyQuery';

describe('useOkapiKyQuery', () => {
  const api = '/api/sources';
  const id = '123';
  const namespace = '@folio/sources';
  let queryClient;

  const mockData = { name: 'Test Source', id };
  const mockListData = [
    { name: 'Test Source 1', id: '111' },
    { name: 'Test Source 2', id: '222' },
  ];

  const mockGet = jest.fn((url) => ({
    json: async () => (url.includes(id) ? mockData : mockListData),
  }));

  beforeAll(() => {
    setLogger({
      log: console.log,
      warn: console.warn,
      error: () => {},
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useNamespace.mockReturnValue([namespace]);
    useOkapiKy.mockReturnValue({ get: mockGet });
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
  });

  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it('should generate query key from api, id and params', async () => {
    const params = { limit: 10, offset: 5 };

    renderHook(
      () => useOkapiKyQuery({ id, api, params }),
      { wrapper }
    );

    await waitFor(() => expect(mockGet).toHaveBeenCalled());

    expect(
      queryClient.getQueryCache().find([
        namespace,
        api,
        id,
        params,
      ])
    ).toBeDefined();
  });

  it('should fetch data correctly when id is provided', async () => {
    const { result } = renderHook(
      () => useOkapiKyQuery({ id, api }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockGet).toHaveBeenCalledWith(`${api}/${id}`, { searchParams: {} });
    expect(result.current.data).toEqual(mockData);
  });

  it('should not fetch if query is disabled', async () => {
    const { result } = renderHook(
      () => useOkapiKyQuery({ id: undefined, api, options: { enabled: false } }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isIdle).toBe(true));
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('should fetch list of resources when id is not provided', async () => {
    const { result } = renderHook(
      () => useOkapiKyQuery({ api }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockGet).toHaveBeenCalledWith(api, { searchParams: {} });
    expect(result.current.data).toEqual(mockListData);
  });

  it('should call GET with correct params', async () => {
    const params = { limit: 10, offset: 5 };

    renderHook(
      () => useOkapiKyQuery({ id, api, params }),
      { wrapper }
    );

    await waitFor(() => expect(mockGet).toHaveBeenCalledWith(`${api}/${id}`, { searchParams: params }));
  });

  it('should show error calling query without api', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useOkapiKyQuery({ id }), { wrapper }))
      .toThrow('useOkapiKyQuery requires an "api" parameter');

    consoleErrorSpy.mockRestore();
  });

  it('should show only one callout when multiple observers share a failed query', async () => {
    const error = new Error('Request failed');
    const sendCallout = jest.fn();

    useCallout.mockReturnValue({ sendCallout });

    mockGet.mockImplementationOnce(() => ({
      json: async () => {
        throw error;
      },
    }));

    const { result: firstResult } = renderHook(
      () => useOkapiKyQuery({ api }),
      { wrapper }
    );

    const { result: secondResult } = renderHook(
      () => useOkapiKyQuery({ api }),
      { wrapper }
    );

    await waitFor(() => {
      expect(firstResult.current.isError).toBe(true);
    });

    await waitFor(() => {
      expect(secondResult.current.isError).toBe(true);
    });

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(sendCallout).toHaveBeenCalledTimes(1);
  });
});
