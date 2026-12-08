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

import { useOkapiKyMutation } from './useOkapiKyMutation';
import { useOkapiKyQuery } from './useOkapiKyQuery';

describe('useOkapiKyMutation', () => {
  const api = '/api/sources';
  const mutationKey = 'QK_SOURCES';
  const id = '123';
  const namespace = '@folio/sources';
  let queryClient;
  let mockRequest;

  const wrapper = ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const mockGet = jest.fn((url) => ({
    json: () => Promise.resolve(
      url === api ? [] : { id }
    ),
  }));

  const doMockRequest = (method, responseBody = JSON.stringify({ id: '123456' })) => {
    if (method === 'post') {
      mockRequest = jest.fn(() => Promise.resolve({
        text: jest.fn(() => Promise.resolve(responseBody)),
      }));
    } else {
      mockRequest = jest.fn(() => Promise.resolve());
    }

    useOkapiKy.mockReturnValue({
      [method]: mockRequest,
      get: mockGet,
    });
  };

  const doMockError = (method, error) => {
    mockRequest = jest.fn().mockRejectedValue(error);

    useOkapiKy.mockReturnValue({
      [method]: mockRequest,
      get: mockGet,
    });
  };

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
    queryClient = new QueryClient();
  });

  it('should call POST with id and correct payload', async () => {
    doMockRequest('post');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, id, api }),
      { wrapper }
    );

    const { result } = renderHook(() => requestResult.current.useCreate(), { wrapper });

    const payload = { name: 'Test Source' };
    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockRequest).toHaveBeenCalledWith(api, { json: { ...payload, id } });
  });

  it('should call POST without id, but correct payload', async () => {
    doMockRequest('post');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, id: undefined, api }),
      { wrapper }
    );

    const { result } = renderHook(() => requestResult.current.useCreate(), { wrapper });

    const payload = { name: 'Test Source' };
    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledWith(api, { json: payload });
  });

  it('should return the parsed response body of a POST as data', async () => {
    doMockRequest('post');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, api }),
      { wrapper }
    );

    const { result } = renderHook(() => requestResult.current.useCreate(), { wrapper });

    result.current.mutate({ name: 'Test Source' });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual({ id: '123456' });
  });

  it('should return null as data if the POST response has no body', async () => {
    doMockRequest('post', '');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, api }),
      { wrapper }
    );

    const { result } = renderHook(() => requestResult.current.useCreate(), { wrapper });

    result.current.mutate({ name: 'Test Source' });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toBeNull();
  });

  it('should call PUT with correct payload and URL', async () => {
    doMockRequest('put');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, id, api }),
      { wrapper }
    );

    const { result } = renderHook(() => requestResult.current.useUpdate(), { wrapper });

    const payload = { name: 'Updated Source' };
    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockRequest).toHaveBeenCalledWith(`${api}/${id}`, { json: payload });
  });

  it('should call DELETE with correct URL', async () => {
    doMockRequest('delete');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, id, api }),
      { wrapper }
    );

    const { result } = renderHook(() => requestResult.current.useDelete(), { wrapper });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockRequest).toHaveBeenCalledWith(`${api}/${id}`, {});
  });

  it('should call DELETE on the api itself without an id if withoutId is set', async () => {
    doMockRequest('delete');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, api }),
      { wrapper }
    );

    const { result } = renderHook(() => requestResult.current.useDelete({ withoutId: true }), { wrapper });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledWith(api, {});
  });

  it('should fail DELETE without an id if withoutId is not set', async () => {
    doMockRequest('delete');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, api }),
      { wrapper }
    );

    const { result } = renderHook(() => requestResult.current.useDelete(), { wrapper });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error.message).toBe('DELETE requires an "id"');
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it('should merge static kyOptions into the request', async () => {
    doMockRequest('post');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, api }),
      { wrapper }
    );

    const kyOptions = { headers: { 'X-Test': '1' }, timeout: false };
    const { result } = renderHook(() => requestResult.current.useCreate({ kyOptions }), { wrapper });

    const payload = { name: 'Test Source' };
    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledWith(api, { json: payload, ...kyOptions });
  });

  it('should send a body from kyOptions instead of the JSON payload', async () => {
    doMockRequest('post');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, api }),
      { wrapper }
    );

    const formData = new FormData();
    const kyOptions = ({ data, overwrite }) => ({ body: data, searchParams: { overwrite } });
    const { result } = renderHook(() => requestResult.current.useCreate({ kyOptions }), { wrapper });

    result.current.mutate({ data: formData, overwrite: true });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledWith(api, { body: formData, searchParams: { overwrite: true } });
  });

  it('should pass kyOptions to PUT', async () => {
    doMockRequest('put');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, id, api }),
      { wrapper }
    );

    const kyOptions = { headers: { 'X-Test': '1' } };
    const { result } = renderHook(() => requestResult.current.useUpdate({ kyOptions }), { wrapper });

    const payload = { name: 'Updated Source' };
    result.current.mutate(payload);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledWith(`${api}/${id}`, { json: payload, ...kyOptions });
  });

  it('should pass kyOptions to DELETE', async () => {
    doMockRequest('delete');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, id, api }),
      { wrapper }
    );

    const kyOptions = { headers: { 'X-Test': '1' } };
    const { result } = renderHook(() => requestResult.current.useDelete({ kyOptions }), { wrapper });

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledWith(`${api}/${id}`, kyOptions);
  });

  it('should not pass kyOptions on to useMutation', async () => {
    doMockRequest('delete');

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, id, api }),
      { wrapper }
    );

    const onSuccess = jest.fn();
    const { result } = renderHook(
      () => requestResult.current.useDelete({ kyOptions: { timeout: false }, onSuccess }),
      { wrapper }
    );

    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(onSuccess).toHaveBeenCalled();
  });

  it('should show error calling mutation without api', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useOkapiKyMutation({ mutationKey, id }), { wrapper }))
      .toThrow('useOkapiKyMutation requires an "api" parameter');

    consoleErrorSpy.mockRestore();
  });

  it('should refetch list and detail queries after successful update', async () => {
    doMockRequest('put');

    renderHook(
      () => useOkapiKyQuery({ api, options: { staleTime: Infinity } }),
      { wrapper }
    );

    renderHook(
      () => useOkapiKyQuery({ api, id, options: { staleTime: Infinity } }),
      { wrapper }
    );

    await waitFor(() => { expect(mockGet).toHaveBeenCalledTimes(2); });

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ api, id }),
      { wrapper }
    );

    const { result: mutationResult } = renderHook(
      () => requestResult.current.useUpdate(),
      { wrapper }
    );

    mutationResult.current.mutate({ name: 'Updated Source' });

    await waitFor(() => {
      expect(mutationResult.current.isSuccess).toBe(true);
    });

    expect(mockGet).toHaveBeenCalledTimes(4);
  });

  it('should refetch list and remove detail query after successful delete', async () => {
    doMockRequest('delete');

    // Mount the list query.
    renderHook(
      () => useOkapiKyQuery({ api, options: { staleTime: Infinity } }),
      { wrapper }
    );

    // Mount the detail query
    const { result } = renderHook(() => {
      useOkapiKyQuery({ api, id, options: { staleTime: Infinity } });

      const mutation = useOkapiKyMutation({ api, id });
      const deleteMutation = mutation.useDelete();

      return { deleteMutation };
    }, { wrapper });

    await waitFor(() => { expect(mockGet).toHaveBeenCalledTimes(2); });

    result.current.deleteMutation.mutate();

    await waitFor(() => {
      expect(result.current.deleteMutation.isSuccess).toBe(true);
    });

    // The list query should be refetched.
    expect(mockGet).toHaveBeenCalledTimes(3);

    // The detail query must not be refetched.
    expect(mockGet.mock.calls.filter(([url]) => url === `${api}/${id}`)).toHaveLength(1);
  });

  it('should not show a callout if errorHandling is disabled', async () => {
    const error = new Error('Request failed');
    const sendCallout = jest.fn();

    useCallout.mockReturnValue({ sendCallout });
    doMockError('post', error);

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, api, errorHandling: false }),
      { wrapper }
    );

    const { result } = renderHook(
      () => requestResult.current.useCreate(),
      { wrapper }
    );

    result.current.mutate({ name: 'Test Source' });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error.message).toBe('Request failed');
    expect(sendCallout).not.toHaveBeenCalled();
  });

  it('should show a callout if a mutation fails', async () => {
    const error = new Error('Request failed');
    const sendCallout = jest.fn();

    useCallout.mockReturnValue({ sendCallout });
    doMockError('post', error);

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ mutationKey, api }),
      { wrapper }
    );

    const { result } = renderHook(
      () => requestResult.current.useCreate(),
      { wrapper }
    );

    result.current.mutate({ name: 'Test Source' });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error.message).toBe('Request failed');

    expect(sendCallout).toHaveBeenCalledTimes(1);
    expect(sendCallout).toHaveBeenCalledWith({
      type: 'error',
      message: expect.stringContaining('Request failed'),
      timeout: 0,
    });
  });

  it('should not refetch queries if autoRefresh is disabled', async () => {
    doMockRequest('put');

    renderHook(
      () => useOkapiKyQuery({ api, options: { staleTime: Infinity } }),
      { wrapper }
    );

    renderHook(
      () => useOkapiKyQuery({ api, id, options: { staleTime: Infinity } }),
      { wrapper }
    );

    await waitFor(() => {
      expect(mockGet).toHaveBeenCalledTimes(2);
    });

    const { result: requestResult } = renderHook(
      () => useOkapiKyMutation({ api, id, autoRefresh: false }),
      { wrapper }
    );

    const { result: mutationResult } = renderHook(
      () => requestResult.current.useUpdate(),
      { wrapper }
    );

    mutationResult.current.mutate({ name: 'Updated Source' });

    await waitFor(() => {
      expect(mutationResult.current.isSuccess).toBe(true);
    });

    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledTimes(2);
  });
});
