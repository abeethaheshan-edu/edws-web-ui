import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiService } from '../core/api/api.service';
import { Net } from '../core/net/net';
import { NetworkService } from '../core/net/network.service';
import { PageResponse } from '../models/page-response.model';
import { FieldReport, FieldReportRequest, toFieldReport } from '../shared/models/field-report.model';

export interface FieldReportQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

@Injectable({ providedIn: 'root' })
export class FieldReportService {
  private readonly api = inject(ApiService);
  private readonly network = inject(NetworkService);

  list(query: FieldReportQuery = {}): Observable<PageResponse<FieldReport>> {
    const net = Net.get();
    net.url = this.api.getApiUrl('fieldReportAll');
    net.params = { page: query.page ?? 1, pageSize: query.pageSize ?? 10 };
    if (query.status) {
      net.addParam('status', query.status);
    }

    return this.network
      .unwrap<Record<string, unknown>>(net)
      .pipe(map((data) => PageResponse.fromJson(data, toFieldReport)));
  }

  submit(request: FieldReportRequest): Observable<FieldReport> {
    const net = Net.post();
    net.url = this.api.getApiUrl('fieldReportCreate');
    net.body = request;

    return this.network.unwrap<Record<string, unknown>>(net).pipe(map(toFieldReport));
  }

  addImage(reportId: string, file: File): Observable<FieldReport> {
    const net = Net.post();
    net.url = this.api.getApiUrl('fieldReportImages', reportId);
    net.addFile('file', file);

    return this.network.unwrap<Record<string, unknown>>(net).pipe(map(toFieldReport));
  }

  approve(reportId: string, note = ''): Observable<FieldReport> {
    const net = Net.post();
    net.url = this.api.getApiUrl('fieldReportApprove', reportId);
    net.body = { note };

    return this.network.unwrap<Record<string, unknown>>(net).pipe(map(toFieldReport));
  }

  reject(reportId: string, note: string): Observable<FieldReport> {
    const net = Net.post();
    net.url = this.api.getApiUrl('fieldReportReject', reportId);
    net.body = { note };

    return this.network.unwrap<Record<string, unknown>>(net).pipe(map(toFieldReport));
  }

  imageUrl(reportId: string, fileName: string): string {
    return this.api.getApiUrl('fieldReportImage', [reportId, fileName]);
  }
}
