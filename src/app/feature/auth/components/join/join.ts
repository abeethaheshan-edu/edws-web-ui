import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthApiService } from '../../../../core/auth/auth-api.service';
import { ApiError } from '../../../../core/net/api-error.model';
import {
  InvitationPreview,
  invitationAreaLine,
  invitationRoleTitle,
  invitationScopeTitle,
} from '../../../../shared/models/invitation.model';
import { PasswordRule } from '../../../../shared/models/auth.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { CustomValidators } from '../../../../shared/validators/custom-validators';

@Component({
  selector: 'app-join',
  standalone: false,
  templateUrl: './join.html',
  styleUrl: './join.scss',
})
export class Join implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly authApi = inject(AuthApiService);

  private readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';

  protected readonly loading = signal(true);
  protected readonly invalidLink = signal(false);
  protected readonly submitting = signal(false);
  protected readonly passwordVisible = signal(false);
  protected readonly confirmVisible = signal(false);
  protected readonly preview = signal<InvitationPreview | null>(null);

  protected readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, CustomValidators.lettersOnly()]],
      telephone: ['', [CustomValidators.phone()]],
      password: ['', [Validators.required, CustomValidators.password(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: CustomValidators.match('password', 'confirmPassword') },
  );

  private readonly passwordValue = toSignal(this.form.controls.password.valueChanges, {
    initialValue: '',
  });

  protected readonly rules = computed<PasswordRule[]>(() => {
    const value = this.passwordValue();
    return [
      { key: 'length', label: 'At least 8 characters', met: value.length >= 8 },
      { key: 'upper', label: 'One uppercase letter', met: /[A-Z]/.test(value) },
      { key: 'lower', label: 'One lowercase letter', met: /[a-z]/.test(value) },
      { key: 'number', label: 'One number', met: /[0-9]/.test(value) },
      { key: 'symbol', label: 'One special character', met: /[^A-Za-z0-9]/.test(value) },
    ];
  });

  protected readonly roleTitle = computed(() => {
    const value = this.preview();
    return value ? invitationRoleTitle(value.role) : '';
  });

  protected readonly scopeTitle = computed(() => {
    const value = this.preview();
    return value ? invitationScopeTitle(value.administrativeScope) : '';
  });

  protected readonly areaLine = computed(() => {
    const value = this.preview();
    return value ? invitationAreaLine(value) : '';
  });

  ngOnInit(): void {
    if (!this.token) {
      this.loading.set(false);
      this.invalidLink.set(true);
      return;
    }

    this.authApi.previewInvitation(this.token).subscribe({
      next: (preview) => {
        this.preview.set(preview);
        if (preview.fullName) {
          this.form.controls.fullName.setValue(preview.fullName);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.invalidLink.set(true);
      },
    });
  }

  protected togglePassword(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected toggleConfirm(): void {
    this.confirmVisible.update((visible) => !visible);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { fullName, telephone, password, confirmPassword } = this.form.getRawValue();
    this.submitting.set(true);

    this.authApi
      .acceptInvitation(this.token, { fullName, telephone, password, confirmPassword })
      .subscribe({
        next: (message) => {
          this.submitting.set(false);
          this.toast.success('Welcome to eDWS', message || 'Your account is ready. Please sign in.');
          void this.router.navigate(['/auth/login'], {
            queryParams: { email: this.preview()?.email ?? '' },
          });
        },
        error: (error: ApiError) => {
          this.submitting.set(false);
          this.toast.error('Could not complete sign-up', error?.message ?? 'Please try again.');
        },
      });
  }
}
