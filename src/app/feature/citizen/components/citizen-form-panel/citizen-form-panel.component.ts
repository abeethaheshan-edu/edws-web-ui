import { Component, inject, Input, OnInit, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';

import { AuthApiService } from '../../../../core/auth/auth-api.service';
import { AuthSessionService } from '../../../../core/auth/auth-session.service';
import { AuthenticatedUser } from '../../../../core/auth/authenticated-user.model';
import { PROVINCES, DISTRICTS } from '../../../../shared/constants/reference-data';
import { PickedLocation } from '../../../../shared/components/location-picker/location-picker.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { CustomValidators } from '../../../../shared/validators/custom-validators';
import { Citizen, CitizenFormValue, CitizenMember, CitizenProperty, PROPERTY_CATEGORIES } from '../../models/citizen.model';

export type CitizenPanelMode = 'create' | 'edit' | 'view';

@Component({
  selector: 'app-citizen-form-panel',
  standalone: false,
  templateUrl: './citizen-form-panel.component.html',
  styleUrl: './citizen-form-panel.component.scss',
})
export class CitizenFormPanelComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly session = inject(AuthSessionService);
  private readonly authApi = inject(AuthApiService);
  private readonly toast = inject(ToastService);

  @Input() mode: CitizenPanelMode = 'create';
  @Input() citizen: Citizen | null = null;

  protected readonly offcanvas = inject(NgbActiveOffcanvas);
  protected readonly categories = PROPERTY_CATEGORIES;
  protected readonly provinces = PROVINCES;
  protected readonly districts = DISTRICTS;
  protected readonly locating = signal('');

  protected readonly form = this.fb.nonNullable.group({
    gnDivision: [{ value: this.session.user()?.gnDivisionName ?? '', disabled: true }],
    gnOfficerName: [{ value: this.session.user()?.fullName ?? '', disabled: true }],
    province: [{ value: this.session.user()?.provinceName ?? '', disabled: true }],
    district: [{ value: this.session.user()?.districtName ?? '', disabled: true }],

    fullName: ['', [Validators.required, CustomValidators.lettersOnly()]],
    nic: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(12)]],
    phone: ['', [Validators.required, CustomValidators.phone()]],
    secondaryPhone: ['', [CustomValidators.phone()]],
    email: ['', [Validators.required, CustomValidators.email()]],

    properties: this.fb.array([this.buildProperty()]),
    members: this.fb.array([] as FormGroup[]),
  });

  ngOnInit(): void {
    this.fillOfficerArea(this.session.user());
    this.authApi.me().subscribe({
      next: (user) => this.fillOfficerArea(user),
      error: () => undefined,
    });

    if (this.citizen) {
      this.fillCitizen(this.citizen);
    }

    if (this.isReadOnly) {
      this.form.disable();
    }
  }

  protected get isReadOnly(): boolean {
    return this.mode === 'view';
  }

  protected get title(): string {
    if (this.mode === 'edit') return 'Edit Citizen';
    if (this.mode === 'view') return 'Citizen Details';
    return 'Register Citizen';
  }

  protected get subtitle(): string {
    if (this.mode === 'edit') return 'Update the household record';
    if (this.mode === 'view') return 'Read only view of this household';
    return 'Household registration for your GN division';
  }

  protected get emailChanged(): boolean {
    return this.mode === 'edit' && !!this.citizen && this.form.controls.email.value.trim().toLowerCase() !== this.citizen.email;
  }

  protected get properties(): FormArray {
    return this.form.controls.properties as FormArray;
  }

  protected get members(): FormArray {
    return this.form.controls.members as FormArray;
  }

  protected propertyAt(index: number): FormGroup {
    return this.properties.at(index) as FormGroup;
  }

  protected memberAt(index: number): FormGroup {
    return this.members.at(index) as FormGroup;
  }

  protected addProperty(): void {
    this.properties.push(this.buildProperty());
  }

  protected removeProperty(index: number): void {
    if (this.properties.length > 1) {
      this.properties.removeAt(index);
    }
  }

  protected addMember(member?: CitizenMember): void {
    this.members.push(
      this.fb.nonNullable.group({
        fullName: [member?.fullName ?? '', [Validators.required, CustomValidators.lettersOnly()]],
        nic: [member?.nic ?? ''],
        phone: [member?.phone ?? '', [CustomValidators.phone()]],
        email: [member?.email ?? '', [CustomValidators.email()]],
      }),
    );
  }

  protected removeMember(index: number): void {
    this.members.removeAt(index);
  }

  protected isOther(index: number): boolean {
    return this.propertyAt(index).controls['category'].value === 'OTHER';
  }

  protected setHomeLocation(index: number, location: PickedLocation): void {
    const property = this.propertyAt(index);
    property.patchValue({ latitude: location.latitude, longitude: location.longitude });
    property.markAsDirty();
  }

  protected useCurrentLocation(index: number): void {
    if (!navigator.geolocation) {
      this.toast.warning('Location unavailable', 'This browser does not support location access.');
      return;
    }

    this.locating.set(String(index));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.propertyAt(index).patchValue({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
        this.locating.set('');
        this.toast.success('Location captured', 'Coordinates added to this property.');
      },
      () => {
        this.locating.set('');
        this.toast.error('Location denied', 'Allow location access, or type the coordinates.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('Check the form', 'Fill in the highlighted fields before submitting.');
      return;
    }

    const value = this.form.getRawValue() as unknown as CitizenFormValue;
    console.log('[CitizenFormPanel] submit', value);
    this.offcanvas.close(value);
  }

  private fillOfficerArea(user: AuthenticatedUser | null): void {
    if (!user) {
      return;
    }
    const area = {
      gnDivision: this.citizen?.gnDivision || user.gnDivisionName,
      province: this.citizen?.province || user.provinceName,
      district: this.citizen?.district || user.districtName,
    };
    this.form.patchValue({ ...area, gnOfficerName: user.fullName });

    if (this.mode === 'create') {
      for (const property of this.properties.controls) {
        const group = property as FormGroup;
        if (!group.controls['province'].value) {
          group.patchValue({ province: area.province });
        }
        if (!group.controls['district'].value) {
          group.patchValue({ district: area.district });
        }
      }
    }
  }

  private fillCitizen(citizen: Citizen): void {
    this.form.patchValue({
      fullName: citizen.fullName,
      nic: citizen.nic,
      phone: citizen.phone,
      secondaryPhone: citizen.secondaryPhone,
      email: citizen.email,
    });

    this.properties.clear();
    const properties = citizen.properties.length ? citizen.properties : [undefined];
    properties.forEach((property) => this.properties.push(this.buildProperty(property)));

    this.members.clear();
    citizen.members.forEach((member) => this.addMember(member));
  }

  private buildProperty(property?: CitizenProperty): FormGroup {
    return this.fb.nonNullable.group({
      houseNo: [property?.houseNo ?? '', [Validators.required]],
      city: [property?.city ?? '', [Validators.required]],
      streetAddress1: [property?.streetAddress1 ?? '', [Validators.required, CustomValidators.notBlank()]],
      streetAddress2: [property?.streetAddress2 ?? ''],
      category: [property?.category || 'HOUSE', [Validators.required]],
      categoryOther: [property?.categoryOther ?? ''],
      province: [property?.province || this.session.user()?.provinceName || ''],
      district: [property?.district || this.session.user()?.districtName || ''],
      latitude: [property?.latitude ?? (null as number | null)],
      longitude: [property?.longitude ?? (null as number | null)],
    }, { validators: [CustomValidators.sriLankaLocation()] });
  }
}
