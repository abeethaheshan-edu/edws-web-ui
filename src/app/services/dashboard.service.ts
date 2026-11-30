import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api/api.service';
import { Net } from '../core/net/net';
import { NetworkService } from '../core/net/network.service';
import { DashboardSummary } from '../shared/models/dashboard-summary.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(ApiService);
  private readonly network = inject(NetworkService);

  summary(): Observable<DashboardSummary> {
    const net = Net.get();
    net.url = this.api.getApiUrl('dashboardSummary');

    return this.network.unwrap<DashboardSummary>(net);
  }
}
