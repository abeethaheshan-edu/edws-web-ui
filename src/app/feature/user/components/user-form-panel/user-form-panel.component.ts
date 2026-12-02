import { Component, inject, Input, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';

import { AuthSessionService } from '../../../../core/auth/auth-session.service';
import { ApiError } from '../../../../core/net/api-error.model';
import { AreaService } from '../../../../services/area.service';
import { DEPARTMENTS, districtsOf, SCOPE_FIELDS } from '../../../../shared/constants/reference-data';
import {
  ACCESS_ROLE_OPTIONS,
  AdministrativeScope,
  ADMINISTRATIVE_SCOPE_LABELS,
  SelectOption,
  USER_ROLE_LABELS,
  UserRole,
} from '../../../../shared/models/user-role.model';
import { ScopeFieldConfig, SystemUser, UserFormValue } from '../../../../shared/models/user.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { CustomValidators } from '../../../../shared/validators/custom-validators';

export type UserPanelMode = 'create' | 'edit' | 'view';

type AreaKey = 'dsDivision' | 'gnDivision';

interface AreaLookup {
  options: SelectOption[];
  loading: boolean;
  adding: boolean;
  request?: Subscription;
}

const DS_EDITOR_ROLES: string[] = [UserRole.SuperAdmin, UserRole.Admin, UserRole.ProvinceAdmin, UserRole.DistrictAdmin];

const AREA_EDITOR_ROLES: Record<AreaKey, string[]> = {
  dsDivision: DS_EDITOR_ROLES,
  gnDivision: [...DS_EDITOR_ROLES, UserRole.DivisionAdmin],
};

const AREA_NOUNS: Record<AreaKey, string> = {
  dsDivision: 'divisions',
  gnDivision: 'GN divisions',
};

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
export class UserFormPanelComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly session = inject(AuthSessionService);
  private readonly areas = inject(AreaService);
  private readonly toast = inject(ToastService);
  protected readonly offcanvas = inject(NgbActiveOffcanvas);

  @Input() mode: UserPanelMode = 'create';
  @Input() user: SystemUser | null = null;

  @Input() admins: SystemUser[] = [];

  protected readonly departments = DEPARTMENTS;
  protected readonly scopeLabels = ADMINISTRATIVE_SCOPE_LABELS;

  protected roleOptions: RoleChoice[] = [];
  protected scopeFields: ScopeFieldConfig[] = [];
  protected districtOptions: SelectOption[] = districtsOf('');
  protected readonly lookups: Record<AreaKey, AreaLookup> = {
    dsDivision: { options: [], loading: false, adding: false },
    gnDivision: { options: [], loading: false, adding: false },
  };

  private levelByRole = new Map<UserRole, AdministrativeScope>();
  private scopeWatch = new Subscription();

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

  ngOnDestroy(): void {
    this.scopeWatch.unsubscribe();
    this.lookups.dsDivision.request?.unsubscribe();
    this.lookups.gnDivision.request?.unsubscribe();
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

  protected optionsFor(field: ScopeFieldConfig): SelectOption[] {
    return field.key === 'district' ? this.districtOptions : (field.options ?? []);
  }

  protected lookup(field: ScopeFieldConfig): AreaLookup {
    return this.lookups[field.key as AreaKey];
  }

  protected searchPlaceholder(field: ScopeFieldConfig): string {
    const parent = this.missingParent(field.key as AreaKey);
    if (parent) {
      return `Select a ${parent} first`;
    }
    return this.lookup(field).loading ? 'Loading...' : field.placeholder;
  }

  protected canEdit(field: ScopeFieldConfig): boolean {
    return AREA_EDITOR_ROLES[field.key as AreaKey].includes(this.session.user()?.role ?? '');
  }

  protected canAdd(field: ScopeFieldConfig): boolean {
    return this.canEdit(field) && !this.missingParent(field.key as AreaKey) && !this.lookup(field).adding;
  }

  protected searchHint(field: ScopeFieldConfig): string {
    const key = field.key as AreaKey;
    const lookup = this.lookups[key];
    if (this.missingParent(key) || lookup.loading) {
      return '';
    }
    const parent = key === 'dsDivision' ? `${this.areaValue('district')} district` : this.areaValue('dsDivision');
    return `${lookup.options.length} ${AREA_NOUNS[key]} in ${parent}.`;
  }

  protected addArea(field: ScopeFieldConfig, name: string): void {
    const key = field.key as AreaKey;
    const lookup = this.lookups[key];
    const parent = this.missingParent(key);
    if (parent) {
      this.toast.warning(`Select a ${parent} first`, `${field.label} needs its parent area.`);
      return;
    }

    const district = this.areaValue('district');
    const request =
      key === 'dsDivision'
        ? this.areas.createDsDivision(name, district)
        : this.areas.createGnDivision(name, district, this.areaValue('dsDivision'));

    lookup.adding = true;
    request.subscribe({
      next: (option) => {
        lookup.adding = false;
        if (!lookup.options.some((item) => item.label === option.label)) {
          lookup.options = [...lookup.options, option].sort((a, b) => a.label.localeCompare(b.label));
        }
        this.scopeControl(key).setValue(option.label);
        this.scopeControl(key).markAsTouched();
        this.toast.success(`${field.label} added`, `${option.label} is now on the list.`);
      },
      error: (error: ApiError) => {
        lookup.adding = false;
        this.toast.error(`Could not add the ${field.label.toLowerCase()}`, error?.message ?? 'Please try again.');
      },
    });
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

    this.watchArea();

    if (this.isReadOnly) {
      this.scopeForm.disable();
    }
  }

  private watchArea(): void {
    this.scopeWatch.unsubscribe();
    this.scopeWatch = new Subscription();

    const province = this.scopeForm.get('province');
    const district = this.scopeForm.get('district');
    const dsDivision = this.scopeForm.get('dsDivision');

    this.districtOptions = districtsOf(province?.value ?? '');

    if (province && district) {
      this.scopeWatch.add(
        province.valueChanges.subscribe((value: string) => {
          this.districtOptions = districtsOf(value);
          if (district.value && !this.districtOptions.some((option) => option.value === district.value)) {
            district.setValue('');
          }
        }),
      );
    }

    if (district && dsDivision) {
      this.scopeWatch.add(district.valueChanges.subscribe(() => this.loadArea('dsDivision')));
      this.loadArea('dsDivision');
    }

    if (dsDivision && this.scopeForm.get('gnDivision')) {
      this.scopeWatch.add(dsDivision.valueChanges.subscribe(() => this.loadArea('gnDivision')));
      this.loadArea('gnDivision');
    }
  }

  private areaValue(key: string): string {
    return (this.scopeForm.get(key)?.value as string) ?? '';
  }

  private missingParent(key: AreaKey): string {
    if (!this.areaValue('district')) {
      return 'district';
    }
    if (key === 'gnDivision' && !this.areaValue('dsDivision')) {
      return 'divisional secretariat';
    }
    return '';
  }

  private loadArea(key: AreaKey): void {
    const lookup = this.lookups[key];
    const control = this.scopeForm.get(key);
    lookup.request?.unsubscribe();

    if (!control) {
      return;
    }

    if (this.missingParent(key)) {
      lookup.options = [];
      lookup.loading = false;
      if (control.value && !this.isReadOnly) {
        control.setValue('');
      }
      return;
    }

    const district = this.areaValue('district');
    const source =
      key === 'dsDivision'
        ? this.areas.dsDivisions(district)
        : this.areas.gnDivisions(district, this.areaValue('dsDivision'));

    lookup.loading = true;
    lookup.request = source.subscribe({
      next: (options) => {
        lookup.loading = false;
        lookup.options = options;
        const current = (control.value as string) ?? '';
        if (current && !options.some((option) => option.label === current)) {
          if (this.isReadOnly) {
            lookup.options = [...options, { value: current, label: current }];
          } else {
            control.setValue('');
          }
        }
      },
      error: (error: ApiError) => {
        lookup.loading = false;
        lookup.options = [];
        this.toast.error('Could not load the area list', error?.message ?? 'Please try again.');
      },
    });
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
