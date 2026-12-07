# useOkapiKyQuery

## Usage

A hook for fetching data from Okapi using `useOkapiKy` and `useQuery` from `react-query`.
The query key is generated from `namespace`, `api`, `id` and `params`: `[namespace, api, id ?? null, params]`. Use `buildOkapiKyKey({ namespace, api, id, params })` to build it, e.g. for `invalidateQueries`.


### When to use

`useOkapiKyQuery` is meant for reading **JSON resources** in the usual FOLIO style: `GET api` or `GET api/id`.

### When not to use

For anything else (e.g. responses that are not JSON, requests that trigger an action), use `useOkapiKy` from `@folio/stripes/core` with `react-query` directly.

## Props

Name | type | description | default | required
--- | --- | --- | --- | ---
`id` | string | Resource ID. Will be appended to the base API (${api}/${id}). | - | false
`api` | string | Base API endpoint. | - | true
`params` | object | URL search parameters (query string parameters). | - | false
`options` | object | Additional useQuery options. | - | false
`errorHandling` | boolean | Enables or disables automatic error handling. When enabled, an error callout is displayed if the query fails. | true | false


## Return Value

Returns a react-query `useQuery` result object with the following properties:

Property | Type | Description
--- | --- | ---
`data` | any | The fetched data from the API
`isLoading` | boolean | True if the query is currently fetching
`isError` | boolean | True if the query encountered an error
`error` | Error | The error object if `isError` is true
`refetch` | function | Manually trigger a refetch

For more see [useQuery documentation](https://tanstack.com/query/v3/docs/react/reference/useQuery).


## useOkapiKyQuery example

```
  import { useOkapiKyQuery } from '@folio/stripes-leipzig-components';

  const { data: book, isLoading: isLoadingBook, isError, error } = useOkapiKyQuery({
    id: bookId,
    api: 'books',
    errorHandling: false,
  });

  if (isLoadingBook) return <div>Loading...</div>;
  if (isError) return <div>Error: {error.message}</div>;

  return (
    <div>
      <h2>{book.title}</h2>
      <p>{book.author}</p>
    </div>
  );

```
