export const buildOkapiKyKey = ({ namespace, api, id, params }) => {
  const key = [namespace, api];

  if (id !== undefined || params !== undefined) {
    key.push(id ?? null);
  }

  if (params !== undefined) {
    key.push(params);
  }

  return key;
};
