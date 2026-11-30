import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiError } from '../../../../core/net/api-error.model';
import { TableColumn } from '../../../../shared/models/table.model';
import { ADMINISTRATIVE_SCOPE_LABELS, AdministrativeScope } from '../../../../shared/models/user-role.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { InboxItem } from '../../models/approval-inbox.model';
import { ApprovalInboxService } from '../../services/approval-inbox.service';

const TYPE_LABELS: Record<string, string> = {
  FLOOD: 'Flood',
  LANDSLIDE: 'Landslide',
  CYCLONE: 'Cyclone',
  DROUGHT: 'Drought',
  TSUNAMI: 'Tsunami',
  WILDFIRE: 'Wildfire',
};

const SEVERITY_LABELS: Record<string, string> = {
  LEVEL_1_3: 'Level 1-3',
  LEVEL_4: 'Level 4',
  LEVEL_5: 'Level 5',
};

const SEVERITY_TONE: Record<string, string> = {
  LEVEL_1_3: 'yellow',
  LEVEL_4: 'orange',
  LEVEL_5: 'red',
};

@Component({
  selector: 'app-approval-inbox',
  standalone: false,
  templateUrl: './approval-inbox.component.html',
  styleUrl: './approval-inbox.component.scss',
})
export class ApprovalInboxComponent implements OnInit {
  private readonly inboxApi = inject(ApprovalInboxService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly items = signal<InboxItem[]>([]);

  protected readonly columns: TableColumn[] = [
    { key: 'alert', header: 'Alert', width: 'minmax(14rem, 2.2fr)' },
    { key: 'type', header: 'Type', width: 'minmax(7rem, 1fr)' },
    { key: 'severity', header: 'Severity', width: 'minmax(7rem, 0.9fr)' },
    { key: 'area', header: 'Affected Area', width: 'minmax(9rem, 1.2fr)' },
    { key: 'level', header: 'Level', width: 'minmax(7rem, 1fr)' },
    { key: 'action', header: 'Action', width: 'minmax(8rem, 0.9fr)', align: 'end' },
  ];

  protected readonly visibleItems = computed<InboxItem[]>(() => this.items().filter((item) => item.bucket === 'ACTION'));

  ngOnInit(): void {
    this.fetch();
  }

  protected typeLabel(type: string): string {
    return TYPE_LABELS[type] ?? type;
  }

  protected severityLabel(severity: string): string {
    return SEVERITY_LABELS[severity] ?? severity;
  }

  protected severityTone(severity: string): string {
    return SEVERITY_TONE[severity] ?? 'yellow';
  }

  protected levelLabel(level: string): string {
    return ADMINISTRATIVE_SCOPE_LABELS[level as AdministrativeScope] ?? level;
  }

  protected open(item: InboxItem): void {
    void this.router.navigate(['/approvals', item.alert.id]);
  }

  protected refresh(): void {
    this.fetch();
  }

  private fetch(): void {
    this.loading.set(true);
    this.inboxApi.load().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.toast.error('Could not load your approvals', error?.message ?? 'Please try again.');
      },
    });
  }
}
