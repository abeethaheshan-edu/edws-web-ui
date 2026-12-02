import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { Observable } from 'rxjs';
import { ApiError } from '../../../../core/net/api-error.model';
import { AlertWorkflowService } from '../../../../services/alert-workflow.service';
import { ApprovalRouteChoiceService } from '../../../../services/approval-route-choice.service';
import { AlertHeader, AlertWorkflow, StepPerson } from '../../../../shared/models/alert-workflow.model';
import { ToastService } from '../../../../shared/services/toast.service';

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

type NoteAction = 'REQUEST_REVISION' | 'REJECT';

@Component({
  selector: 'app-approval-review',
  standalone: false,
  templateUrl: './approval-review.component.html',
  styleUrl: './approval-review.component.scss',
})
export class ApprovalReviewComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly workflowApi = inject(AlertWorkflowService);
  private readonly routeChoice = inject(ApprovalRouteChoiceService);
  private readonly toast = inject(ToastService);

  private readonly alertId = this.route.snapshot.paramMap.get('alertId') ?? '';
  private objectUrls: string[] = [];

  protected readonly loading = signal(true);
  protected readonly documentLoading = signal(true);
  protected readonly alert = signal<AlertHeader | null>(null);
  protected readonly workflow = signal<AlertWorkflow | null>(null);
  protected readonly pages = signal<SafeUrl[]>([]);
  protected readonly documentReady = signal(false);
  protected readonly working = signal(false);

  protected readonly noteAction = signal<NoteAction | null>(null);
  protected readonly responsible = signal<StepPerson | null>(null);
  protected note = '';

  ngOnInit(): void {
    this.loadHeader();
    this.loadWorkflow();
    this.loadDocument();
  }

  ngOnDestroy(): void {
    this.releasePages();
  }

  protected get title(): string {
    return this.alert()?.title || this.workflow()?.referenceCode || 'Alert';
  }

  protected typeLabel(type: string | undefined): string {
    return type ? TYPE_LABELS[type] ?? type : '';
  }

  protected severityLabel(severity: string | undefined): string {
    return severity ? SEVERITY_LABELS[severity] ?? severity : '';
  }

  private loadHeader(): void {
    this.workflowApi.header(this.alertId).subscribe({
      next: (header) => this.alert.set(header),
      error: () => undefined,
    });
  }

  protected onAction(action: string): void {
    if (action === 'REQUEST_REVISION' || action === 'REJECT') {
      this.note = '';
      this.responsible.set(action === 'REQUEST_REVISION' ? this.resolveResponsible() : null);
      this.noteAction.set(action);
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

  protected onRouteChange(workflow: AlertWorkflow): void {
    this.workflow.set(workflow);
  }

  protected back(): void {
    void this.router.navigate(['/dashboard']);
  }

  protected cancel(): void {
    void this.router.navigate(['/approvals']);
  }

  protected downloadPdf(): void {
    this.workflowApi.pdf(this.alertId).subscribe({
      next: (blob) => window.open(URL.createObjectURL(blob), '_blank'),
      error: (error: ApiError) => this.toast.error('Could not open the PDF', error?.message ?? 'Please try again.'),
    });
  }

  private resolveResponsible(): StepPerson | null {
    const workflow = this.workflow();
    if (!workflow || workflow.myStepOrder === null) {
      return null;
    }

    const current = workflow.steps.find((step) => step.order === workflow.myStepOrder);
    if (!current) {
      return null;
    }

    if (current.dependsOn === null) {
      return workflow.createdBy;
    }

    const previous = workflow.steps.find((step) => step.order === current.dependsOn);
    return previous?.actedBy ?? previous?.assignee ?? null;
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
        this.toast.error('Could not load the approval', error?.message ?? 'Please try again.');
      },
    });
  }

  private loadDocument(): void {
    this.documentLoading.set(true);
    this.workflowApi.documentInfo(this.alertId).subscribe({
      next: (info) => {
        this.documentReady.set(info.pageCount > 0);
        this.releasePages();
        this.documentLoading.set(false);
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
      error: () => {
        this.documentReady.set(false);
        this.documentLoading.set(false);
      },
    });
  }

  private releasePages(): void {
    this.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    this.objectUrls = [];
    this.pages.set([]);
  }
}
