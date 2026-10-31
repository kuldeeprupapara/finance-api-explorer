import { ResponseMetadata } from './api.models';

/** Mirrors com.example.finance.dto.screener.ScreenerRequest.ScreenerCriterion. */
export interface ScreenerCriterion {
  field: string;
  operator: string;
  value: string;
}

/** Mirrors com.example.finance.dto.screener.ScreenerRequest. */
export interface ScreenerRequest {
  region: string;
  quoteType: string;
  criteria: ScreenerCriterion[];
  size: number;
  offset: number;
}

/** Mirrors com.example.finance.dto.screener.ScreenerResult.ScreenerResultItem. */
export interface ScreenerResultItem {
  symbol: string;
  shortName: string | null;
  regularMarketPrice: number | null;
  changePercent: number | null;
  marketCap: number | null;
  exchange: string | null;
}

/** Mirrors com.example.finance.dto.screener.ScreenerResult. */
export interface ScreenerResult {
  total: number;
  items: ScreenerResultItem[];
  metadata: ResponseMetadata;
}
