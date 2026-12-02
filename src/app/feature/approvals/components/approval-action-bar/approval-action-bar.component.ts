import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AlertWorkflow } from '../../../../shared/models/alert-workflow.model';

@Component({
  selector: 'app-approval-action-bar',
  standalone: false,
  templateUrl: './approval-action-bar.component.html',
  styleUrl: './approval-action-bar.component.scss',
})
export class ApprovalActionBarComponent {
  @Input({ required: true }) workflow!: AlertWorkflow;
  @Input() working = false;

  @Output() act = new EventEmitter<string>();
  @Output() cancel = new EventEmitter<void>();
  @Output() back = new EventEmitter<void>();

  protected can(action: string): boolean {
    const allowed = this.workflow.allowedActions?.includes(action) ?? false;
    return action === 'ACKNOWLEDGE' ? allowed : this.workflow.myTurn && allowed;
  }

  protected get hasDecision(): boolean {
    return this.can('SUBMIT') || this.can('APPROVE') || this.can('ACKNOWLEDGE') || this.can('REQUEST_REVISION') || this.can('REJECT');
  }

  protected run(action: string): void {
    if (!this.working) {
      this.act.emit(action);
    }
  }
}
