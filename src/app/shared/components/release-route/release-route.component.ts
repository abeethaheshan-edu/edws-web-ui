import { Component, EventEmitter, inject, Input, Output, signal } from '@angular/core';
import { ApiError } from '../../../core/net/api-error.model';
import { AlertWorkflowService } from '../../../services/alert-workflow.service';
import { AlertWorkflow } from '../../models/alert-workflow.model';
import { PopupService } from '../../popup/popup.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-release-route',
  standalone: false,
  templateUrl: './release-route.component.html',
  styleUrl: './release-route.component.scss',
})
export class ReleaseRouteComponent {
  private readonly workflowApi = inject(AlertWorkflowService);
  private readonly popup = inject(PopupService);
  private readonly toast = inject(ToastService);

  @Input({ required: true }) workflow!: AlertWorkflow;
  @Input() immediateRequested = false;

  @Output() workflowChange = new EventEmitter<AlertWorkflow>();

  protected readonly saving = signal(false);

  protected get isNationalAreaAlert(): boolean {
    return this.workflow.creationLevel === 'NATIONAL' && !this.workflow.islandWide;
  }

  protected get decidesOnApproval(): boolean {
    return this.workflow.allowedActions?.includes('RELEASE_NOW') ?? false;
  }

  protected get canChange(): boolean {
    return this.workflow.allowedActions?.includes('CHANGE_IMMEDIATE') ?? false;
  }

  protected changeRoute(): void {
    const makeImmediate = !this.workflow.immediate;

    this.popup
      .confirm({
        title: makeImmediate ? 'Release after the national approval?' : 'Go back to the normal route?',
        message: makeImmediate
          ? 'The alert is released as soon as the National Approver approves it. Province and district admins only acknowledge it.'
          : 'After the national approval, every affected province and district must approve before release.',
        confirmText: makeImmediate ? 'Make immediate' : 'Use normal route',
        variant: makeImmediate ? 'danger' : 'primary',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.saveRoute(makeImmediate);
        }
      });
  }

  private saveRoute(immediate: boolean): void {
    this.saving.set(true);
    this.workflowApi.changeImmediate(this.workflow.alertId, immediate).subscribe({
      next: (workflow) => {
        this.saving.set(false);
        this.toast.success(immediate ? 'Alert is now immediate' : 'Normal route restored');
        this.workflowChange.emit(workflow);
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.toast.error('Could not change the route', error?.message ?? 'Please try again.');
      },
    });
  }
}
