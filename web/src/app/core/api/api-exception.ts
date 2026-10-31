import { ApiError } from '../models/api.models';

/** Thrown by ApiClient for every failed call; always carries a normalized ApiError shape. */
export class ApiException extends Error {
  constructor(readonly error: ApiError) {
    super(error.message);
    this.name = 'ApiException';
  }
}

export function isApiException(value: unknown): value is ApiException {
  return value instanceof ApiException;
}

/**
 * Normalizes any thrown value into a displayable ApiError. Used by every page's
 * error-state binding so an error that didn't come from ApiClient (a thrown
 * non-HTTP error, for instance) still renders as an error instead of silently
 * falling through to the empty state.
 */
export function toDisplayError(error: unknown): ApiError | null {
  if (!error) {
    return null;
  }
  if (error instanceof ApiException) {
    return error.error;
  }
  const message = error instanceof Error ? error.message : String(error);
  return {
    timestamp: new Date().toISOString(),
    status: 0,
    code: 'CLIENT_ERROR',
    message,
    requestId: 'n/a',
    details: {},
  };
}
