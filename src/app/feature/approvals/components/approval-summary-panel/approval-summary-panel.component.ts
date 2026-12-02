import { Component, Input } from '@angular/core';
import {
  ALERT_STATUS_LABELS,
  ALERT_STATUS_TONE,
  ACTION_LABELS,
  AlertStep,
  AlertWorkflow,
  STEP_STATUS_TONE,
} from '../../../../shared/models/alert-workflow.model';
import { ADMINISTRATIVE_SCOPE_LABELS, AdministrativeScope } from '../../../../shared/models/user-role.model';

@Component({
  selector: 'app-approval-summary-panel',
  standalone: false,
  templateUrl: './approval-summary-panel.component.html',
  styleUrl: './approval-summary-panel.component.scss',
})
export class ApprovalSummaryPanelComponent {
  @Input({ required: true }) workflow!: AlertWorkflow;

  protected readonly statusLabels = ALERT_STATUS_LABELS;
  protected readonly statusTones = ALERT_STATUS_TONE;
  protected readonly stepStatusTones = STEP_STATUS_TONE;
  protected readonly actionLabels = ACTION_LABELS;

  protected levelLabel(level: string | null): string {
    if (!level) {
      return 'National';
    }
    return ADMINISTRATIVE_SCOPE_LABELS[level as AdministrativeScope] ?? level;
  }

  protected badgeOf(tone: string | undefined): string {
    const variants: Record<string, string> = {
      success: 'success',
      warning: 'warning',
      danger: 'danger',
      info: 'info',
      neutral: 'secondary',
    };
    return variants[tone ?? 'neutral'] ?? 'secondary';
  }

  protected stageLabel(step: AlertStep): string {
    return step.stage === 'REVIEW' ? 'Review' : 'Approval';
  }

  protected stepStatusLabel(step: AlertStep): string {
    const map: Record<string, string> = {
      WAITING: 'Waiting',
      PENDING: 'In progress',
      APPROVED: 'Approved',
      REVISION_REQUESTED: 'Revision requested',
    };
    return map[step.status] ?? step.status;
  }

  protected initials(name: string | null | undefined): string {
    const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) {
      return '?';
    }
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (parts[0][0] + last).toUpperCase();
  }
}
