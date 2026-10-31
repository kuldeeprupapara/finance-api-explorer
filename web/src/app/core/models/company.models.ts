import { ResponseMetadata } from './api.models';

/** Mirrors com.example.finance.dto.company.CompanySummary. */
export interface CompanySummary {
  symbol: string;
  shortName: string | null;
  longName: string | null;
  currency: string | null;
  exchange: string | null;
  regularMarketPrice: number | null;
  previousClose: number | null;
  marketCap: number | null;
  trailingPE: number | null;
  forwardPE: number | null;
  dividendYield: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  averageVolume: number | null;
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.company.CompanyProfile. */
export interface CompanyProfile {
  symbol: string;
  longName: string | null;
  sector: string | null;
  industry: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  fullTimeEmployees: number | null;
  longBusinessSummary: string | null;
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.company.FinancialStatement.FinancialPeriodValue. */
export interface FinancialPeriodValue {
  fiscalPeriod: string | null;
  asOfEpoch: number | null;
  value: number | null;
  currency: string | null;
}

/** Mirrors com.example.finance.dto.company.FinancialStatement. */
export interface FinancialStatement {
  symbol: string;
  period: string;
  totalRevenue: FinancialPeriodValue[];
  netIncome: FinancialPeriodValue[];
  operatingIncome: FinancialPeriodValue[];
  ebitda: FinancialPeriodValue[];
  freeCashFlow: FinancialPeriodValue[];
  additionalMetrics: Record<string, number>;
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.company.OptionContract. */
export interface OptionContract {
  contractSymbol: string | null;
  strike: number | null;
  lastPrice: number | null;
  bid: number | null;
  ask: number | null;
  volume: number | null;
  openInterest: number | null;
  impliedVolatility: number | null;
  inTheMoney: boolean;
  expirationEpoch: number | null;
}

/** Mirrors com.example.finance.dto.company.OptionsChain. */
export interface OptionsChain {
  symbol: string;
  underlyingPrice: number | null;
  expirationDates: number[];
  selectedExpiration: number | null;
  calls: OptionContract[];
  puts: OptionContract[];
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.company.HolderInfo.MajorHolder. */
export interface MajorHolder {
  organization: string | null;
  sharesHeld: number | null;
  percentHeld: number | null;
  reportDateEpoch: number | null;
}

/** Mirrors com.example.finance.dto.company.HolderInfo. */
export interface HolderInfo {
  symbol: string;
  insidersPercentHeld: number | null;
  institutionsPercentHeld: number | null;
  topInstitutionalHolders: MajorHolder[];
  topMutualFundHolders: MajorHolder[];
  metadata: ResponseMetadata;
}

/** Mirrors com.example.finance.dto.company.SustainabilityScore. */
export interface SustainabilityScore {
  symbol: string;
  totalEsg: number | null;
  environmentScore: number | null;
  socialScore: number | null;
  governanceScore: number | null;
  peerGroup: string | null;
  ratingMonthEpoch: number | null;
  metadata: ResponseMetadata;
}
