import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ApiError } from '../../../../core/net/api-error.model';
import { AuthSessionService } from '../../../../core/auth/auth-session.service';
import { FieldReportService } from '../../../../services/field-report.service';
import {
  DISASTER_TYPE_OPTIONS,
  FIELD_REPORT_STATUS_LABELS,
  FIELD_REPORT_STATUS_TONE,
  FieldReport,
} from '../../../../shared/models/field-report.model';
import { UserRole } from '../../../../shared/models/user-role.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { UiLoaderService } from '../../../../shared/ui-loader/ui-loader.service';

@Component({
  selector: 'app-field-report-page',
  standalone: false,
  templateUrl: './field-report-page.component.html',
  styleUrl: './field-report-page.component.scss',
})
export class FieldReportPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(FieldReportService);
  private readonly session = inject(AuthSessionService);
  private readonly toast = inject(ToastService);
  private readonly loader = inject(UiLoaderService);

  protected readonly typeOptions = DISASTER_TYPE_OPTIONS;
  protected readonly statusLabels = FIELD_REPORT_STATUS_LABELS;
  protected readonly statusTones = FIELD_REPORT_STATUS_TONE;

  protected readonly reports = signal<FieldReport[]>([]);
  protected readonly loading = signal(true);
  protected readonly statusFilter = signal<string>('');
  protected readonly submitting = signal(false);
  protected readonly rejecting = signal<string | null>(null);
  protected rejectNote = '';

  private selectedFiles: File[] = [];

  protected readonly canSubmit = computed(() => this.session.user()?.role === UserRole.FieldOfficer);
  protected readonly canReview = computed(() => this.session.user()?.role === UserRole.Admin);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required]],
    description: ['', [Validators.required]],
    type: ['', [Validators.required]],
    latitude: [''],
    longitude: [''],
  });

  ngOnInit(): void {
    this.fetch();
  }

  protected setStatusFilter(value: string): void {
    this.statusFilter.set(value);
    this.fetch();
  }

  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFiles = input.files ? Array.from(input.files) : [];
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const lat = raw.latitude ? Number(raw.latitude) : null;
    const lng = raw.longitude ? Number(raw.longitude) : null;

    this.submitting.set(true);
    this.service
      .submit({
        title: raw.title,
        description: raw.description,
        type: raw.type,
        location: lat !== null && lng !== null ? { latitude: lat, longitude: lng } : null,
        observationPoints: [],
      })
      .subscribe({
        next: (report) => this.uploadImages(report.id),
        error: (error: ApiError) => {
          this.submitting.set(false);
          this.toast.error('Could not send the report', error?.message ?? 'Please try again.');
        },
      });
  }

  protected approve(report: FieldReport): void {
    this.loader.show('Approving report...');
    this.service.approve(report.id, '').subscribe({
      next: () => {
        this.loader.hide();
        this.toast.success('Field report approved');
        this.fetch();
      },
      error: (error: ApiError) => {
        this.loader.hide();
        this.toast.error('Approve failed', error?.message ?? 'Please try again.');
      },
    });
  }

  protected startReject(report: FieldReport): void {
    this.rejecting.set(report.id);
    this.rejectNote = '';
  }

  protected cancelReject(): void {
    this.rejecting.set(null);
    this.rejectNote = '';
  }

  protected confirmReject(report: FieldReport): void {
    const note = this.rejectNote.trim();
    if (!note) {
      return;
    }
    this.loader.show('Rejecting report...');
    this.service.reject(report.id, note).subscribe({
      next: () => {
        this.loader.hide();
        this.rejecting.set(null);
        this.toast.success('Field report rejected');
        this.fetch();
      },
      error: (error: ApiError) => {
        this.loader.hide();
        this.toast.error('Reject failed', error?.message ?? 'Please try again.');
      },
    });
  }

  private uploadImages(reportId: string): void {
    const files = [...this.selectedFiles];
    if (!files.length) {
      this.finishSubmit();
      return;
    }

    let remaining = files.length;
    files.forEach((file) => {
      this.service.addImage(reportId, file).subscribe({
        next: () => {
          remaining -= 1;
          if (remaining === 0) {
            this.finishSubmit();
          }
        },
        error: () => {
          remaining -= 1;
          if (remaining === 0) {
            this.finishSubmit();
          }
        },
      });
    });
  }

  private finishSubmit(): void {
    this.submitting.set(false);
    this.selectedFiles = [];
    this.form.reset({ title: '', description: '', type: '', latitude: '', longitude: '' });
    this.toast.success('Field report sent to head office');
    this.fetch();
  }

  private fetch(): void {
    this.loading.set(true);
    this.service.list({ status: this.statusFilter() || undefined, page: 1, pageSize: 50 }).subscribe({
      next: (result) => {
        this.reports.set(result.items);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.toast.error('Could not load field reports', error?.message ?? 'Please try again.');
      },
    });
  }
}
