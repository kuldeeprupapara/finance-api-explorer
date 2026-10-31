/** Mirrors com.example.finance.dto.ApiError on the backend. */
export interface ApiError {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  requestId: string;
  details: Record<string, unknown>;
}

/** Mirrors com.example.finance.health.EndpointStatus. */
export type EndpointStatus = 'VERIFIED' | 'AVAILABLE_WITH_LIMITATIONS' | 'EXPERIMENTAL' | 'UNAVAILABLE';

/** Mirrors com.example.finance.dto.EndpointHealthDto. */
export interface EndpointHealth {
  name: string;
  applicationRoute: string;
  upstreamRoute: string;
  status: EndpointStatus;
  requiresAuthentication: boolean;
  lastSuccess: string | null;
  lastAttempt: string | null;
  lastHttpStatus: number | null;
  lastResponseDurationMs: number | null;
  lastErrorSummary: string | null;
}

/** Mirrors com.example.finance.dto.SystemHealth. */
export interface SystemHealth {
  status: string;
  timestamp: string;
  endpoints: EndpointHealth[];
}

/** Mirrors com.example.finance.dto.ResponseMetadata. */
export interface ResponseMetadata {
  source: 'REAL';
  fetchedAt: string;
  cached: boolean;
  stale: boolean;
}

export type RequestStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

/** One captured request/response pair, shown in the Request/Response inspector and the recent-requests widget. */
export interface ApiCallRecord {
  id: string;
  method: string;
  url: string;
  queryParams: Record<string, string>;
  status: number | null;
  durationMs: number | null;
  timestamp: string;
  ok: boolean;
  errorMessage?: string;
}
