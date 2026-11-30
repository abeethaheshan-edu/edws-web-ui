import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { Net } from '../../../core/net/net';
import { NetworkService } from '../../../core/net/network.service';
import { AlertWorkflowService } from '../../../services/alert-workflow.service';
import { InboxAlert, InboxItem, participates, toInboxItem } from '../models/approval-inbox.model';

interface AlertPage {
  content: Record<string, unknown>[];
  totalItems: number;
}

const BUCKET_ORDER: Record<string, number> = { ACTION: 0, WAITING: 1, DONE: 2 };

@Injectable({ providedIn: 'root' })
export class ApprovalInboxService {
  private readonly api = inject(ApiService);
  private readonly network = inject(NetworkService);
  private readonly workflowApi = inject(AlertWorkflowService);

  load(): Observable<InboxItem[]> {
    return this.pendingAlerts().pipe(
      map((alerts) => alerts.filter((alert) => alert.status !== 'DRAFT')),
      switchMap((alerts) => this.withWorkflows(alerts)),
    );
  }

  private withWorkflows(alerts: InboxAlert[]): Observable<InboxItem[]> {
    if (!alerts.length) {
      return of([]);
    }

    const streams = alerts.map((alert) =>
      this.workflowApi.workflow(alert.id).pipe(
        map((workflow) => (participates(workflow) ? toInboxItem(alert, workflow) : null)),
        catchError(() => of<InboxItem | null>(null)),
      ),
    );

    return forkJoin(streams).pipe(map((items) => this.sort(items.filter((item): item is InboxItem => item !== null))));
  }

  private sort(items: InboxItem[]): InboxItem[] {
    return [...items].sort((left, right) => {
      const byBucket = (BUCKET_ORDER[left.bucket] ?? 9) - (BUCKET_ORDER[right.bucket] ?? 9);
      if (byBucket !== 0) {
        return byBucket;
      }
      return (right.alert.submittedAt ?? '').localeCompare(left.alert.submittedAt ?? '');
    });
  }

  private pendingAlerts(): Observable<InboxAlert[]> {
    const net = Net.get();
    net.url = `${this.api.getApiUrl('alertAll')}?pageSize=200`;

    return this.network.unwrap<AlertPage>(net).pipe(map((page) => (page?.content ?? []).map((json) => this.toInboxAlert(json))));
  }

  private toInboxAlert(json: Record<string, unknown>): InboxAlert {
    return {
      id: (json['id'] as string) ?? '',
      referenceCode: (json['referenceCode'] as string) ?? '',
      title: (json['title'] as string) ?? '',
      type: (json['type'] as string) ?? '',
      severity: (json['severity'] as string) ?? '',
      status: (json['status'] as string) ?? '',
      areaName: (json['areaName'] as string) ?? '',
      creationLevel: (json['creationLevel'] as string) ?? '',
      islandWide: Boolean(json['islandWide']),
      createdByName: (json['createdByName'] as string) ?? '',
      submittedAt: (json['submittedAt'] as string) ?? null,
      updatedAt: (json['updatedAt'] as string) ?? null,
    };
  }
}
