const showErrorInfo = async (error, { callout, formatMessage }) => {
  let response;
  let responseText;

  try {
    response = error?.response?.clone();
    responseText = await response?.text();
  } catch {
    // Response is missing or cannot be read
  }

  let errorResponse;
  let plainTextMessage;

  if (responseText) {
    try {
      errorResponse = JSON.parse(responseText);
    } catch {
      const contentType = response?.headers.get('content-type')
        ?.split(';')[0]
        .trim()
        .toLowerCase();

      if (contentType === 'text/plain') {
        plainTextMessage = responseText.trim();
      }
    }
  }

  const backendMessage = (
    Array.isArray(errorResponse?.errors)
      ? errorResponse.errors.map((entry) => entry?.message)
        .filter(Boolean)
        .join('\n')
      : undefined
  ) || errorResponse?.message
    || errorResponse?.error
    || (typeof errorResponse === 'string' ? errorResponse : undefined)
    || plainTextMessage;

  const errorMessage =
    backendMessage
    || error?.message
    || formatMessage({ id: 'stripes-leipzig-components.showErrorInfo.errorHasOccurred' });

  const prefix = formatMessage({ id: 'stripes-leipzig-components.showErrorInfo.error' });

  callout?.sendCallout?.({
    type: 'error',
    message: `${prefix}: ${errorMessage}`,
    timeout: 0,
  });

  return errorMessage;
};

export default showErrorInfo;
