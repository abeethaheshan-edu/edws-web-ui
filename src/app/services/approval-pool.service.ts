import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../core/api/api.service';
import { Net } from '../core/net/net';
import { NetworkService } from '../core/net/network.service';
import { AvailabilityChange, PoolTeam, UnassignedStep } from '../shared/models/approval-pool.model';

@Injectable({ providedIn: 'root' })
export class ApprovalPoolService {
  private readonly api = inject(ApiService);
  private readonly network = inject(NetworkService);

  pool(): Observable<PoolTeam> {
    const net = Net.get();
    net.url = this.api.getApiUrl('approvalPoolView');

    return this.network.unwrap<PoolTeam>(net);
  }

  unassignedSteps(): Observable<UnassignedStep[]> {
    const net = Net.get();
    net.url = this.api.getApiUrl('approvalPoolUnassigned');

    return this.network.unwrap<UnassignedStep[]>(net);
  }

  availabilityLog(userId: string): Observable<AvailabilityChange[]> {
    const net = Net.get();
    net.url = this.api.getApiUrl('approvalAvailabilityLog', userId);

    return this.network.unwrap<AvailabilityChange[]>(net);
  }

  setMyAvailability(available: boolean): Observable<boolean> {
    const net = Net.put();
    net.url = this.api.getApiUrl('approvalMyAvailability');
    net.body = { available };

    return this.network.unwrap<boolean>(net).pipe(map((value) => value ?? available));
  }
}
