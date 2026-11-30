import { Component, inject, Input, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';

import { AuthSessionService } from '../../../../core/auth/auth-session.service';
import { DEPARTMENTS, SCOPE_FIELDS } from '../../../../shared/constants/reference-data';
import {
  ACCESS_ROLE_OPTIONS,
  AdministrativeScope,
  ADMINISTRATIVE_SCOPE_LABELS,
  SelectOption,
  USER_ROLE_LABELS,
  UserRole,
} from '../../../../shared/models/user-role.model';
import { ScopeFieldConfig, SystemUser, UserFormValue } from '../../../../shared/models/user.model';
import { CustomValidators } from '../../../../shared/validators/custom-validators';

export type UserPanelMode = 'create' | 'edit' | 'view';

interface RoleChoice extends SelectOption<UserRole> {
  level: AdministrativeScope;
}

const CREATION_MATRIX: Record<string, Array<{ role: UserRole; level: AdministrativeScope }>> = {
  [UserRole.SuperAdmin]: [
    { role: UserRole.Admin, level: AdministrativeScope.National },
    { role: UserRole.ProvinceAdmin, level: AdministrativeScope.Province },
    { role: UserRole.FieldOfficer, level: AdministrativeScope.National },
    { role: UserRole.Approver, level: AdministrativeScope.National },
    { role: UserRole.Reviewer, level: AdministrativeScope.National },
    { role: UserRole.Drawer, level: AdministrativeScope.National },
  ],
  [UserRole.Admin]: [
    { role: UserRole.Approver, level: AdministrativeScope.National },
    { role: UserRole.Reviewer, level: AdministrativeScope.National },
    { role: UserRole.Drawer, level: AdministrativeScope.National },
  ],
  [UserRole.ProvinceAdmin]: [
    { role: UserRole.DistrictAdmin, level: AdministrativeScope.District },
    { role: UserRole.Approver, level: AdministrativeScope.Province },
    { role: UserRole.Reviewer, level: AdministrativeScope.Province },
    { role: UserRole.Drawer, level: AdministrativeScope.Province },
  ],
  [UserRole.DistrictAdmin]: [
    { role: UserRole.DivisionAdmin, level: AdministrativeScope.Division },
    { role: UserRole.Approver, level: AdministrativeScope.District },
    { role: UserRole.Reviewer, level: AdministrativeScope.District },
    { role: UserRole.Drawer, level: AdministrativeScope.District },
  ],
  [UserRole.DivisionAdmin]: [
    { role: UserRole.GnOfficer, level: AdministrativeScope.GnDivision },
  ],
};

@Component({
  selector: 'app-user-form-panel',
  standalone: false,
  templateUrl: './user-form-panel.component.html',
  styleUrl: './user-form-panel.component.scss',
})
export class UserFormPanelComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly session = inject(AuthSessionService);
  protected readonly offcanvas = inject(NgbActiveOffcanvas);

  @Input() mode: UserPanelMode = 'create';
  @Input() user: SystemUser | null = null;

  @Input() admins: SystemUser[] = [];

  protected readonly departments = DEPARTMENTS;
  protected readonly scopeLabels = ADMINISTRATIVE_SCOPE_LABELS;

  protected roleOptions: RoleChoice[] = [];
  protected scopeFields: ScopeFieldConfig[] = [];

  private levelByRole = new Map<UserRole, AdministrativeScope>();

  protected readonly form = this.fb.nonNullable.group({
    scope: ['', [Validators.required]],
    fullName: ['', [Validators.required, CustomValidators.lettersOnly()]],
    email: ['', [Validators.required, CustomValidators.email()]],
    telephone: ['', [Validators.required, CustomValidators.phone()]],
    department: ['', [Validators.required]],
    role: ['', [Validators.required]],
    reportsToAdminId: [''],
    officeAddress: ['', [Validators.required, CustomValidators.notBlank()]],
  });

  protected readonly scopeForm: FormGroup = new FormGroup({});

  ngOnInit(): void {
    this.roleOptions = this.buildRoleOptions();
    this.levelByRole = new Map(this.roleOptions.map((option) => [option.value, option.level]));

    this.form.controls.scope.valueChanges.subscribe((scope) => {
      this.buildScopeFields(scope as AdministrativeScope | '');
    });

    this.form.controls.role.valueChanges.subscribe((role) => this.syncReportsTo(role as UserRole | ''));

    if (this.user) {
      this.form.patchValue({
        scope: this.user.scope,
        fullName: this.user.fullName,
        email: this.user.email,
        telephone: this.user.telephone,
        department: this.user.department,
        role: this.user.role,
        reportsToAdminId: this.user.reportsToAdminId ?? '',
        officeAddress: this.user.officeAddress,
      });
      this.scopeForm.patchValue(this.user.scopeDetails as Record<string, string>);
    }

    if (this.isReadOnly) {
      this.form.disable();
      this.scopeForm.disable();
    }
  }

  protected get isReadOnly(): boolean {
    return this.mode === 'view';
  }

  protected get title(): string {
    if (this.mode === 'edit') return 'Edit Official';
    if (this.mode === 'view') return 'Official Details';
    return 'Register Official';
  }

  protected get subtitle(): string {
    if (this.mode === 'edit') return 'Update administrative access';
    if (this.mode === 'view') return 'Read only view of this account';
    return 'Provision new administrative access';
  }

  protected get selectedLevelLabel(): string {
    const scope = this.form.controls.scope.value as AdministrativeScope | '';
    return scope ? this.scopeLabels[scope] : '';
  }

  protected get hasRoleChoices(): boolean {
    return this.roleOptions.length > 0;
  }

  protected get needsReportingAdmin(): boolean {
    const role = this.form.controls.role.value;
    return role === UserRole.Reviewer || role === UserRole.Drawer || role === UserRole.Approver;
  }

  protected scopeControl(key: string): FormControl<string> {
    return this.scopeForm.get(key) as FormControl<string>;
  }

  protected adminOptionLabel(admin: SystemUser): string {
    const role = USER_ROLE_LABELS[admin.role] ?? admin.role;
    const area =
      admin.scopeDetails.gnDivision ||
      admin.scopeDetails.dsDivision ||
      admin.scopeDetails.district ||
      admin.scopeDetails.province ||
      '';
    return area ? `${admin.fullName} — ${role} — ${area}` : `${admin.fullName} — ${role}`;
  }

  protected selectRole(role: UserRole): void {
    if (this.isReadOnly) {
      return;
    }
    this.form.controls.role.setValue(role);
    this.form.controls.role.markAsTouched();

    const level = this.levelByRole.get(role);
    if (level) {
      this.form.controls.scope.setValue(level);
    }
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.scopeForm.invalid) {
      this.form.markAllAsTouched();
      this.scopeForm.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const value: UserFormValue = {
      ...raw,
      scope: raw.scope as AdministrativeScope,
      role: raw.role as UserRole,
      scopeDetails: this.scopeForm.getRawValue(),
    };

    this.offcanvas.close(value);
  }

  private buildRoleOptions(): RoleChoice[] {
    const creatorRole = this.session.user()?.role ?? '';
    const entries = CREATION_MATRIX[creatorRole] ?? [];

    const choices: RoleChoice[] = entries.map((entry) => {
      const option = ACCESS_ROLE_OPTIONS.find((item) => item.value === entry.role);
      return {
        value: entry.role,
        label: option?.label ?? entry.role,
        description: option?.description,
        level: entry.level,
      };
    });

    if (this.user && !choices.some((choice) => choice.value === this.user?.role)) {
      const option = ACCESS_ROLE_OPTIONS.find((item) => item.value === this.user?.role);
      choices.push({
        value: this.user.role,
        label: option?.label ?? this.user.role,
        description: option?.description,
        level: this.user.scope,
      });
    }

    return choices;
  }

  private buildScopeFields(scope: AdministrativeScope | ''): void {
    const previous: Record<string, string> = this.scopeForm.getRawValue();

    Object.keys(this.scopeForm.controls).forEach((key) => this.scopeForm.removeControl(key));
    this.scopeFields = scope ? SCOPE_FIELDS[scope] : [];

    for (const field of this.scopeFields) {
      const validators: ValidatorFn[] = [];
      if (field.required) {
        validators.push(Validators.required);
      }
      if (field.type === 'number') {
        validators.push(CustomValidators.numbersOnly(field.length));
      }

      this.scopeForm.addControl(
        field.key,
        new FormControl(previous[field.key] ?? '', { nonNullable: true, validators }),
      );
    }

    if (this.isReadOnly) {
      this.scopeForm.disable();
    }
  }

  private syncReportsTo(role: UserRole | ''): void {
    const control = this.form.controls.reportsToAdminId;

    if (role === UserRole.Reviewer || role === UserRole.Drawer || role === UserRole.Approver) {
      control.addValidators(Validators.required);
    } else {
      control.removeValidators(Validators.required);
      control.setValue('', { emitEvent: false });
    }
    control.updateValueAndValidity({ emitEvent: false });
  }
}
