import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { Observable } from 'rxjs';
import { ApiError } from '../../../../core/net/api-error.model';
import { AlertWorkflowService } from '../../../../services/alert-workflow.service';
import { ApprovalRouteChoiceService } from '../../../../services/approval-route-choice.service';
import {
  ACTION_LABELS,
  ALERT_STATUS_LABELS,
  ALERT_STATUS_TONE,
  AlertHeader,
  AlertStep,
  AlertWorkflow,
  STEP_STATUS_TONE,
  stepTitle,
} from '../../../../shared/models/alert-workflow.model';
import { ToastService } from '../../../../shared/services/toast.service';

type NoteAction = 'REQUEST_REVISION' | 'REJECT';

const FOOTER_ACTIONS = ['SUBMIT', 'APPROVE', 'REQUEST_REVISION', 'REJECT', 'ACKNOWLEDGE'];

@Component({
  selector: 'app-alert-workflow',
  standalone: false,
  templateUrl: './alert-workflow.component.html',
  styleUrl: './alert-workflow.component.scss',
})
export class AlertWorkflowComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly workflowApi = inject(AlertWorkflowService);
  private readonly routeChoice = inject(ApprovalRouteChoiceService);
  private readonly toast = inject(ToastService);

  private readonly alertId = this.route.snapshot.paramMap.get('alertId') ?? '';
  private objectUrls: string[] = [];

  protected readonly loading = signal(true);
  protected readonly workflow = signal<AlertWorkflow | null>(null);
  protected readonly header = signal<AlertHeader | null>(null);
  protected readonly pages = signal<SafeUrl[]>([]);
  protected readonly documentReady = signal(false);
  protected readonly working = signal(false);
  protected readonly noteAction = signal<NoteAction | null>(null);
  protected note = '';

  protected readonly statusLabels = ALERT_STATUS_LABELS;
  protected readonly statusTones = ALERT_STATUS_TONE;
  protected readonly stepStatusTones = STEP_STATUS_TONE;
  protected readonly actionLabels = ACTION_LABELS;

  ngOnInit(): void {
    this.workflowApi.header(this.alertId).subscribe({
      next: (header) => this.header.set(header),
      error: () => undefined,
    });
    this.loadWorkflow();
    this.loadDocument();
  }

  ngOnDestroy(): void {
    this.releasePages();
  }

  protected footerActions(workflow: AlertWorkflow): string[] {
    return workflow.allowedActions.filter((action) => FOOTER_ACTIONS.includes(action));
  }

  protected onRouteChange(workflow: AlertWorkflow): void {
    this.workflow.set(workflow);
  }

  protected stepHeading(step: AlertStep): string {
    return stepTitle(step);
  }

  protected back(): void {
    void this.router.navigate(['/disasters']);
  }

  protected openPdf(): void {
    this.workflowApi.pdf(this.alertId).subscribe({
      next: (blob) => window.open(URL.createObjectURL(blob), '_blank'),
      error: (error: ApiError) => this.toast.error('Could not open the PDF', error?.message ?? 'Please try again.'),
    });
  }

  protected runAction(action: string): void {
    if (action === 'REQUEST_REVISION' || action === 'REJECT') {
      this.noteAction.set(action);
      this.note = '';
      return;
    }

    if (action === 'SUBMIT') {
      this.execute(this.workflowApi.submit(this.alertId), 'Submitted for approval');
    } else if (action === 'APPROVE') {
      this.approveWithRouteChoice();
    } else if (action === 'ACKNOWLEDGE') {
      this.execute(this.workflowApi.acknowledge(this.alertId), 'Acknowledged');
    }
  }

  private approveWithRouteChoice(): void {
    if (!this.workflow()?.allowedActions.includes('RELEASE_NOW')) {
      this.execute(this.workflowApi.approve(this.alertId), 'Approval recorded');
      return;
    }
    this.routeChoice.chooseRoute().subscribe((route) => {
      if (!route) {
        return;
      }
      const releaseNow = route === 'RELEASE_NOW';
      this.execute(
        this.workflowApi.approve(this.alertId, '', releaseNow),
        releaseNow ? 'Approved and released to citizens' : 'Approval recorded',
      );
    });
  }

  protected confirmNote(): void {
    const action = this.noteAction();
    const text = this.note.trim();
    if (!action || !text) {
      return;
    }

    const request =
      action === 'REQUEST_REVISION'
        ? this.workflowApi.requestRevision(this.alertId, text)
        : this.workflowApi.reject(this.alertId, text);

    this.execute(request, action === 'REQUEST_REVISION' ? 'Revision requested' : 'Alert rejected');
    this.noteAction.set(null);
  }

  protected cancelNote(): void {
    this.noteAction.set(null);
    this.note = '';
  }

  private execute(request: Observable<unknown>, success: string): void {
    this.working.set(true);
    request.subscribe({
      next: () => {
        this.working.set(false);
        this.toast.success(success);
        this.loadWorkflow();
        this.loadDocument();
      },
      error: (error: ApiError) => {
        this.working.set(false);
        this.toast.error('Action failed', error?.message ?? 'Please try again.');
      },
    });
  }

  private loadWorkflow(): void {
    this.loading.set(true);
    this.workflowApi.workflow(this.alertId).subscribe({
      next: (data) => {
        this.workflow.set(data);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.toast.error('Could not load the workflow', error?.message ?? 'Please try again.');
      },
    });
  }

  private loadDocument(): void {
    this.workflowApi.documentInfo(this.alertId).subscribe({
      next: (info) => {
        this.documentReady.set(info.pageCount > 0);
        this.releasePages();
        for (let page = 1; page <= info.pageCount; page++) {
          this.workflowApi.pageImage(this.alertId, page).subscribe({
            next: (blob) => {
              const url = URL.createObjectURL(blob);
              this.objectUrls.push(url);
              this.pages.update((current) => [...current, this.sanitizer.bypassSecurityTrustUrl(url)]);
            },
            error: () => undefined,
          });
        }
      },
      error: () => this.documentReady.set(false),
    });
  }

  private releasePages(): void {
    this.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    this.objectUrls = [];
    this.pages.set([]);
  }
}
