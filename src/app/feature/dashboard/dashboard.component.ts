import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ApiError } from '../../core/net/api-error.model';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardSummary } from '../../shared/models/dashboard-summary.model';
import { ADMINISTRATIVE_SCOPE_LABELS, AdministrativeScope } from '../../shared/models/user-role.model';
import { ALERT_STATUS_LABELS } from '../../shared/models/alert-workflow.model';
import { ToastService } from '../../shared/services/toast.service';

interface DashboardTile {
  label: string;
  value: number;
  icon: string;
  highlight: boolean;
}

interface StatusCount {
  label: string;
  value: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly dashboard = inject(DashboardService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly summary = signal<DashboardSummary | null>(null);

  protected readonly levelLabel = computed(() => {
    const value = this.summary();
    if (!value) {
      return '';
    }
    return ADMINISTRATIVE_SCOPE_LABELS[value.level as AdministrativeScope] ?? value.level;
  });

  protected readonly tiles = computed<DashboardTile[]>(() => {
    const value = this.summary();
    if (!value) {
      return [];
    }
    return [
      { label: 'Total Alerts', value: value.alertsTotal, icon: 'alert-triangle', highlight: false },
      { label: 'Awaiting My Action', value: value.alertsAwaitingMe, icon: 'shield-check', highlight: true },
      { label: 'Pending Field Reports', value: value.fieldReportsPending, icon: 'file-text', highlight: false },
      { label: 'Citizens in My Division', value: value.citizensInMyDivision, icon: 'user-plus', highlight: false },
      { label: 'Officials in My Area', value: value.officialsInMyArea, icon: 'users', highlight: false },
      { label: 'Response Partners', value: value.thirdPartiesInMyArea, icon: 'layers', highlight: false },
    ];
  });

  protected readonly statusCounts = computed<StatusCount[]>(() => {
    const value = this.summary();
    if (!value || !value.alertsByStatus) {
      return [];
    }
    return Object.entries(value.alertsByStatus).map(([status, count]) => ({
      label: ALERT_STATUS_LABELS[status] ?? status,
      value: count,
    }));
  });

  ngOnInit(): void {
    this.dashboard.summary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.toast.error('Could not load the dashboard', error?.message ?? 'Please try again.');
      },
    });
  }
}
