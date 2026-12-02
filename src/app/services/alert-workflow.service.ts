import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../core/api/api.service';
import { Net } from '../core/net/net';
import { NetworkService } from '../core/net/network.service';
import { AlertDocumentInfo, AlertHeader, AlertWorkflow } from '../shared/models/alert-workflow.model';

@Injectable({ providedIn: 'root' })
export class AlertWorkflowService {
  private readonly api = inject(ApiService);
  private readonly network = inject(NetworkService);

  workflow(alertId: string): Observable<AlertWorkflow> {
    const net = Net.get();
    net.url = this.api.getApiUrl('alertWorkflow', alertId);

    return this.network.unwrap<AlertWorkflow>(net);
  }

  header(alertId: string): Observable<AlertHeader> {
    const net = Net.get();
    net.url = this.api.getApiUrl('alertDetails', alertId);

    return this.network.unwrap<Record<string, unknown>>(net).pipe(
      map((json) => ({
        id: (json['id'] as string) ?? alertId,
        referenceCode: (json['referenceCode'] as string) ?? '',
        title: (json['title'] as string) ?? '',
        type: (json['type'] as string) ?? '',
        severity: (json['severity'] as string) ?? '',
        areaScope: (json['areaScope'] as string) ?? null,
        areaName: (json['areaName'] as string) ?? null,
        creationLevel: (json['creationLevel'] as string) ?? null,
        islandWide: Boolean(json['islandWide']),
        immediateRequested: Boolean(json['immediateRequested']),
      })),
    );
  }

  submit(alertId: string): Observable<unknown> {
    const net = Net.post();
    net.url = this.api.getApiUrl('alertSubmit', alertId);

    return this.network.unwrap<unknown>(net);
  }

  approve(alertId: string, note = '', releaseNow = false): Observable<AlertWorkflow> {
    const net = Net.post();
    net.url = this.api.getApiUrl('alertApprove', alertId);
    net.body = { note, releaseNow };

    return this.network.unwrap<AlertWorkflow>(net);
  }

  requestRevision(alertId: string, note: string): Observable<AlertWorkflow> {
    const net = Net.post();
    net.url = this.api.getApiUrl('alertRevision', alertId);
    net.body = { note };

    return this.network.unwrap<AlertWorkflow>(net);
  }

  reject(alertId: string, note: string): Observable<AlertWorkflow> {
    const net = Net.post();
    net.url = this.api.getApiUrl('alertReject', alertId);
    net.body = { note };

    return this.network.unwrap<AlertWorkflow>(net);
  }

  changeImmediate(alertId: string, immediate: boolean): Observable<AlertWorkflow> {
    const net = Net.put();
    net.url = this.api.getApiUrl('alertImmediate', alertId);
    net.body = { immediate };

    return this.network.unwrap<AlertWorkflow>(net);
  }

  acknowledge(alertId: string): Observable<AlertWorkflow> {
    const net = Net.post();
    net.url = this.api.getApiUrl('alertAcknowledge', alertId);

    return this.network.unwrap<AlertWorkflow>(net);
  }

  documentInfo(alertId: string): Observable<AlertDocumentInfo> {
    const net = Net.get();
    net.url = this.api.getApiUrl('alertDocument', alertId);

    return this.network.unwrap<AlertDocumentInfo>(net);
  }

  pageImage(alertId: string, pageNumber: number): Observable<Blob> {
    const net = Net.get();
    net.url = this.api.getApiUrl('alertDocumentPage', [alertId, pageNumber]);
    net.responseType = 'blob';

    return this.network.request<Blob>(net);
  }

  pdfUrl(alertId: string): string {
    return this.api.getApiUrl('alertDocumentPdf', alertId);
  }

  pdf(alertId: string): Observable<Blob> {
    const net = Net.get();
    net.url = this.api.getApiUrl('alertDocumentPdf', alertId);
    net.responseType = 'blob';

    return this.network.request<Blob>(net).pipe(map((blob) => blob));
  }
}
