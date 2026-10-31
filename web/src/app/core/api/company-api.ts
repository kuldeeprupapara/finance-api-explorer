import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CompanyProfile,
  CompanySummary,
  FinancialStatement,
  HolderInfo,
  OptionsChain,
  SustainabilityScore,
} from '../models/company.models';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class CompanyApi {
  private readonly api = inject(ApiClient);

  getSummary(symbol: string): Observable<CompanySummary> {
    return this.api.get<CompanySummary>(`/company/${encodeURIComponent(symbol)}/summary`);
  }

  getFinancials(symbol: string, period: 'annual' | 'quarterly'): Observable<FinancialStatement> {
    return this.api.get<FinancialStatement>(`/company/${encodeURIComponent(symbol)}/financials`, {
      period,
    });
  }

  getOptions(symbol: string, expiration?: number): Observable<OptionsChain> {
    return this.api.get<OptionsChain>(`/company/${encodeURIComponent(symbol)}/options`, {
      expiration,
    });
  }

  getProfile(symbol: string): Observable<CompanyProfile> {
    return this.api.get<CompanyProfile>(`/company/${encodeURIComponent(symbol)}/profile`);
  }

  getHolders(symbol: string): Observable<HolderInfo> {
    return this.api.get<HolderInfo>(`/company/${encodeURIComponent(symbol)}/holders`);
  }

  getSustainability(symbol: string): Observable<SustainabilityScore> {
    return this.api.get<SustainabilityScore>(`/company/${encodeURIComponent(symbol)}/sustainability`);
  }
}
