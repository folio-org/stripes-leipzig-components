import { useIntl } from 'react-intl';
import {
  useMutation,
  useQueryClient,
} from 'react-query';

import {
  useCallout,
  useNamespace,
  useOkapiKy,
} from '@folio/stripes/core';

import { buildOkapiKyKey } from './buildOkapiKyKey';
import showErrorInfo from './showErrorInfo';

// kyOptions can be an object or a function
const resolveKyOptions = (kyOptions, variables) => (
  (typeof kyOptions === 'function' ? kyOptions(variables) : kyOptions) ?? {}
);

// send the payload as JSON, unless kyOptions has a body (e.g. a file)
const withPayload = (payload, kyOptions) => (
  'body' in kyOptions ? kyOptions : { json: payload, ...kyOptions }
);

export const useOkapiKyMutation = ({
  mutationKey,
  id,
  api,
  errorHandling = true,
  autoRefresh = true,
} = {}) => {
  if (!api) throw new Error('useOkapiKyMutation requires an "api" parameter');

  const ky = useOkapiKy();
  const queryClient = useQueryClient();
  const { formatMessage } = useIntl();
  const callout = useCallout();
  const [namespace] = useNamespace();
  const key = Array.isArray(mutationKey)
    ? mutationKey
    : [mutationKey ?? api];

  const useMutationRequest = (method, { withoutId = false, kyOptions, onSuccess, ...options } = {}) => {
    return useMutation({
      mutationKey: [namespace, ...key],
      mutationFn: async (payload) => {
        const requestOptions = resolveKyOptions(kyOptions, payload);

        switch (method) {
          case 'post': {
            const response = await ky.post(api, withPayload(id ? { ...payload, id } : payload, requestOptions));
            const text = await response.text();

            return text ? JSON.parse(text) : null;
          }

          case 'put':
            if (!id) throw new Error('PUT requires an "id"');
            await ky.put(`${api}/${id}`, withPayload(payload, requestOptions));

            return null;

          case 'delete':
            if (!id && !withoutId) throw new Error('DELETE requires an "id"');

            await ky.delete(id ? `${api}/${id}` : api, requestOptions);

            return null;

          default:
            throw new Error(`Unsupported HTTP method: ${method}`);
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        if (autoRefresh) {
          if (method === 'delete') {
            // Remove the deleted resource query without refetching it
            queryClient.removeQueries(
              buildOkapiKyKey({ namespace, api, id: id ?? null }),
              { inactive: true }
            );

            // Refresh list queries only after deleting a resource by ID
            if (id) {
              await queryClient.invalidateQueries(
                buildOkapiKyKey({ namespace, api, id: null })
              );
            }
          } else {
            // Refresh all queries for this API after create or update
            await queryClient.invalidateQueries(
              buildOkapiKyKey({ namespace, api })
            );
          }
        }

        return onSuccess?.(data, variables, context);
      },
      onError: async (error, variables, context) => {
        if (errorHandling) {
          await showErrorInfo(error, { callout, formatMessage });
        }

        return options.onError?.(error, variables, context);
      },
    });
  };

  return {
    useCreate: (options) => useMutationRequest('post', options),
    useUpdate: (options) => useMutationRequest('put', options),
    useDelete: (options) => useMutationRequest('delete', options),
  };
};
