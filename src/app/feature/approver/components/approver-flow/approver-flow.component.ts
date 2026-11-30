import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ApiError } from '../../../../core/net/api-error.model';
import { ApprovalPoolService } from '../../../../services/approval-pool.service';
import {
  AvailabilityChange,
  FlatPoolTeam,
  PoolMember,
  PoolTeam,
  UnassignedStep,
  flattenPoolTeam,
} from '../../../../shared/models/approval-pool.model';
import { ADMINISTRATIVE_SCOPE_LABELS, AdministrativeScope } from '../../../../shared/models/user-role.model';
import { ToastService } from '../../../../shared/services/toast.service';

@Component({
  selector: 'app-approver-flow',
  standalone: false,
  templateUrl: './approver-flow.component.html',
  styleUrl: './approver-flow.component.scss',
})
export class ApproverFlowComponent implements OnInit {
  private readonly pool = inject(ApprovalPoolService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly poolTeam = signal<PoolTeam | null>(null);
  protected readonly unassigned = signal<UnassignedStep[]>([]);

  protected readonly selectedMember = signal<PoolMember | null>(null);
  protected readonly logLoading = signal(false);
  protected readonly log = signal<AvailabilityChange[]>([]);

  protected readonly teams = computed<FlatPoolTeam[]>(() => flattenPoolTeam(this.poolTeam()));

  ngOnInit(): void {
    this.pool.pool().subscribe({
      next: (team) => {
        this.poolTeam.set(team);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.toast.error('Could not load the approver pool', error?.message ?? 'Please try again.');
      },
    });

    this.pool.unassignedSteps().subscribe({
      next: (steps) => this.unassigned.set(steps),
      error: () => this.unassigned.set([]),
    });
  }

  protected levelLabel(level: string): string {
    return ADMINISTRATIVE_SCOPE_LABELS[level as AdministrativeScope] ?? level;
  }

  protected openLog(member: PoolMember): void {
    this.selectedMember.set(member);
    this.logLoading.set(true);
    this.log.set([]);

    this.pool.availabilityLog(member.id).subscribe({
      next: (entries) => {
        this.log.set(entries);
        this.logLoading.set(false);
      },
      error: (error: ApiError) => {
        this.logLoading.set(false);
        this.toast.error('Could not load the availability log', error?.message ?? 'Please try again.');
      },
    });
  }

  protected closeLog(): void {
    this.selectedMember.set(null);
    this.log.set([]);
  }
}
