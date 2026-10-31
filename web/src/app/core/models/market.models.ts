import { ResponseMetadata, EndpointStatus } from './api.models';

/** Mirrors com.example.finance.dto.market.HistoricalCandle. */
export interface HistoricalCandle {
  timestamp: number;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  adjustedClose: number | null;
  volume: number | null;
}

/** Mirrors com.example.finance.dto.market.CorporateAction. */
export interface CorporateAction {
  timestamp: number;
  type: 'DIVIDEND' | 'SPLIT';
  dividendAmount: number | null;
  splitNumerator: number | null;
  splitDenominator: number | null;
}

/** Mirrors com.example.finance.dto.market.ChartResponse. */
export interface ChartResponse {
  symbol: string;
  currency: string | null;
  exchangeName: string | null;
  timezone: string | null;
  gmtOffsetSeconds: number;
  interval: string;
  range: string;
  candles: HistoricalCandle[];
  dividends: CorporateAction[];
  splits: CorporateAction[];
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.market.StockQuote. */
export interface StockQuote {
  symbol: string;
  shortName: string | null;
  longName: string | null;
  currency: string | null;
  exchange: string | null;
  marketState: string | null;
  regularMarketPrice: number | null;
  previousClose: number | null;
  change: number | null;
  changePercent: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  open: number | null;
  volume: number | null;
  regularMarketTime: number | null;
  delayed: boolean;
  metadata: ResponseMetadata;
  bid: number | null;
  ask: number | null;
}

/** Mirrors com.example.finance.dto.market.SearchResult. */
export interface SearchResultItem {
  symbol: string;
  shortName: string | null;
  longName: string | null;
  exchange: string | null;
  quoteType: string | null;
  typeDisplay: string | null;
}

export interface SearchResult {
  query: string;
  items: SearchResultItem[];
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.market.MarketSummary. */
export interface MarketIndex {
  symbol: string;
  shortName: string | null;
  regularMarketPrice: number | null;
  change: number | null;
  changePercent: number | null;
  marketState: string | null;
}

export interface MarketSummary {
  region: string;
  indices: MarketIndex[];
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.market.MarketTime. */
export interface MarketTime {
  exchange: string | null;
  marketState: string | null;
  serverTimeEpoch: number | null;
  timezone: string | null;
  metadata: ResponseMetadata;
}

export type AssetClass = 'EQUITY' | 'ETF' | 'INDEX' | 'CRYPTO';

export interface MarketExchange {
  id: string;
  name: string;
  region: string;
  country: string;
  timezone: string;
  currency: string;
  assetClasses: AssetClass[];
}

export interface MarketCoverage {
  exchanges: MarketExchange[];
  assetClasses: AssetClass[];
}

export type MarketSessionState = 'OPEN' | 'PRE_MARKET' | 'AFTER_HOURS' | 'CLOSED' | 'HOLIDAY' | 'UNKNOWN';

export interface MarketSession {
  exchangeId: string;
  exchangeName: string;
  region: string;
  timezone: string;
  state: MarketSessionState;
  localTimeEpoch: number;
  nextOpenEpoch: number | null;
  nextCloseEpoch: number | null;
  continuous: boolean;
  /** Today's session open/close and last close, epoch seconds. Optional until backend supplies them. */
  openEpoch?: number | null;
  closeEpoch?: number | null;
  lastCloseEpoch?: number | null;
}

/** Mirrors com.example.finance.dto.market.TrendingResponse. */
export interface TrendingSymbol {
  symbol: string;
  shortName: string | null;
  regularMarketPrice: number | null;
  changePercent: number | null;
}

export interface TrendingResponse {
  region: string;
  symbols: TrendingSymbol[];
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.market.StreamingStatus. */
export interface StreamingStatus {
  status: EndpointStatus;
  transport: string;
  message: string;
  activeSubscriptions: string[];
}
