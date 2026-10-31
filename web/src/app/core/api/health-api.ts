import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { EndpointHealth, SystemHealth } from '../models/api.models';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class HealthApi {
  private readonly api = inject(ApiClient);

  getSystemHealth(): Observable<SystemHealth> {
    return this.api.get<SystemHealth>('/system/health');
  }

  getEndpointStatuses(): Observable<EndpointHealth[]> {
    return this.api.get<EndpointHealth[]>('/market/endpoints/status');
  }
}
