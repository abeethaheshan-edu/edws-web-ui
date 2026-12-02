import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { catchError, combineLatest, debounceTime, distinctUntilChanged, map, Observable, of, startWith, switchMap } from 'rxjs';

import { AuthSessionService } from '../../../core/auth/auth-session.service';
import { AlertService } from '../../../services/alert.service';
import { FileAttachment } from '../../../shared/models/file-attachment.model';
import { ImpactPreview, RegisteredHome } from '../../../shared/models/impact-preview.model';
import { DISTRICTS, districtsOf } from '../../../shared/constants/reference-data';
import { AdministrativeScope } from '../../../shared/models/user-role.model';
import { CustomValidators } from '../../../shared/validators/custom-validators';
import { AreaSummary, RegistryCountStatus } from '../models/area-summary.model';
import {
  AlertSeverity,
  AreaScope,
  DisasterAlert,
  DisasterAlertDraft,
  DisasterType,
  GeoPoint,
} from '../models/disaster-alert.model';
import { isValidBoundary, polygonAreaSqKm } from '../models/polygon-geometry';
import { boundaryRequired } from '../validators/boundary-validator';

interface RegistryCount {
  status: RegistryCountStatus;
  preview: ImpactPreview | null;
}

interface CountedArea {
  islandWide: boolean;
  points: GeoPoint[];
}

const REGISTRY_COUNT_DELAY_MS = 400;

@Injectable()
export class AlertDraftStore {
  private readonly fb = inject(FormBuilder);
  private readonly alertService = inject(AlertService);
  private readonly session = inject(AuthSessionService);

  readonly choosesAffectedDistricts = [AdministrativeScope.National, AdministrativeScope.Province].includes(
    this.session.user()?.administrativeScope as AdministrativeScope,
  );

  readonly form = this.fb.nonNullable.group({
    details: this.fb.nonNullable.group({
      title: ['', [Validators.required, Validators.minLength(6), CustomValidators.notBlank()]],
      type: ['' as DisasterType | '', [Validators.required]],
      severity: ['' as AlertSeverity | '', [Validators.required]],
      description: ['', [Validators.required, Validators.minLength(20), CustomValidators.notBlank()]],
      attachments: [[] as FileAttachment[]],
    }),
    area: this.fb.nonNullable.group({
      islandWide: [false],
      immediateRequested: [false],
      scope: ['' as AreaScope | '', [Validators.required]],
      areaName: ['', [Validators.required]],
      boundary: [[] as GeoPoint[], [boundaryRequired()]],
      affectedDistricts: [[] as string[], [Validators.required]],
    }),
    impact: this.fb.nonNullable.group({
      estimatedPopulation: [null as number | null, [Validators.required, CustomValidators.numbersOnly()]],
      criticalInfrastructure: [null as number | null, [Validators.required, CustomValidators.numbersOnly()]],
      displacedFamilies: [null as number | null, [CustomValidators.numbersOnly()]],
      casualties: [null as number | null, [CustomValidators.numbersOnly()]],
      notes: [''],
    }),
  });

  private readonly boundary = toSignal(this.form.controls.area.controls.boundary.valueChanges, {
    initialValue: this.form.controls.area.controls.boundary.value,
  });

  private readonly islandWide = toSignal(this.form.controls.area.controls.islandWide.valueChanges, {
    initialValue: this.form.controls.area.controls.islandWide.value,
  });

  private readonly registryCount = signal<RegistryCount>({ status: 'waiting', preview: null });

  readonly registeredHomes = computed<RegisteredHome[]>(() =>
    this.islandWide() ? [] : (this.registryCount().preview?.homes ?? []),
  );

  readonly areaSummary = computed<AreaSummary>(() => {
    const points = this.boundary();
    const { status, preview } = this.registryCount();

    return {
      islandWide: this.islandWide(),
      landAreaSqKm: polygonAreaSqKm(points),
      registeredPeople: preview?.registeredPeople ?? null,
      registeredHouseholds: preview?.households ?? null,
      criticalInfrastructure: preview?.criticalPlaces ?? null,
      registryCountStatus: status,
      boundaryValidated: isValidBoundary(points),
      vertexCount: points.length,
    };
  });

  constructor() {
    const areaControls = this.form.controls.area.controls;

    areaControls.islandWide.valueChanges
      .pipe(startWith(areaControls.islandWide.value), takeUntilDestroyed())
      .subscribe((islandWide) => this.applyCoverage(islandWide));

    combineLatest([
      areaControls.islandWide.valueChanges.pipe(startWith(areaControls.islandWide.value)),
      areaControls.boundary.valueChanges.pipe(startWith(areaControls.boundary.value)),
    ])
      .pipe(
        debounceTime(REGISTRY_COUNT_DELAY_MS),
        map(([islandWide, points]): CountedArea => ({
          islandWide,
          points: !islandWide && isValidBoundary(points) ? points : [],
        })),
        distinctUntilChanged((previous, current) => JSON.stringify(previous) === JSON.stringify(current)),
        switchMap((area) => this.countRegisteredPeople(area)),
        takeUntilDestroyed(),
      )
      .subscribe((registryCount) => {
        this.registryCount.set(registryCount);
        this.fillDistrictsFromRegistry(registryCount.preview);
      });
  }

  setAffectedDistricts(districtNames: string[]): void {
    const control = this.form.controls.area.controls.affectedDistricts;
    control.setValue([...new Set(districtNames)]);
    control.markAsDirty();
    control.markAsTouched();
  }

  private fillDistrictsFromRegistry(preview: ImpactPreview | null): void {
    const control = this.form.controls.area.controls.affectedDistricts;
    if (!preview || control.disabled || control.value.length) {
      return;
    }
    const allowedNames = this.allowedDistrictNames();
    const districtNames = preview.districtNames.filter((name) => allowedNames.includes(name));
    if (districtNames.length) {
      this.setAffectedDistricts(districtNames);
    }
  }

  allowedDistrictNames(): string[] {
    const user = this.session.user();
    const districts = user?.administrativeScope === AdministrativeScope.Province ? districtsOf(user.provinceName) : DISTRICTS;
    return districts.map((district) => district.value);
  }

  startIslandWide(): void {
    this.form.controls.area.controls.islandWide.setValue(true);
  }

  private applyCoverage(islandWide: boolean): void {
    const { scope, areaName, boundary, immediateRequested, affectedDistricts } = this.form.controls.area.controls;
    const areaFields = [scope, areaName, boundary];

    if (islandWide) {
      areaFields.forEach((control) => control.disable({ emitEvent: false }));
      affectedDistricts.disable({ emitEvent: false });
      immediateRequested.setValue(false, { emitEvent: false });
    } else {
      areaFields.forEach((control) => control.enable({ emitEvent: false }));
      if (this.choosesAffectedDistricts) {
        affectedDistricts.enable({ emitEvent: false });
      } else {
        affectedDistricts.disable({ emitEvent: false });
      }
    }
  }

  private countRegisteredPeople(area: CountedArea): Observable<RegistryCount> {
    if (!area.islandWide && !area.points.length) {
      return of({ status: 'waiting', preview: null });
    }
    this.registryCount.update((current) => ({ ...current, status: 'loading' }));

    const preview$ = area.islandWide
      ? this.alertService.previewIslandWideImpact()
      : this.alertService.previewImpact(area.points);

    return preview$.pipe(
      map((preview): RegistryCount => ({ status: 'ready', preview })),
      catchError(() => of<RegistryCount>({ status: 'failed', preview: null })),
    );
  }

  groupFor(stepId: string): FormGroup | null {
    const group = this.form.get(stepId);
    return group instanceof FormGroup ? group : null;
  }

  loadFrom(alert: DisasterAlert): void {
    this.form.patchValue({
      details: {
        title: alert.title,
        type: alert.type,
        severity: alert.severity,
        description: alert.description,
        attachments: [...alert.attachments],
      },
      area: {
        islandWide: alert.area.islandWide,
        immediateRequested: alert.immediateRequested,
        scope: alert.area.scope,
        areaName: alert.area.islandWide ? '' : alert.area.areaName,
        boundary: [...alert.area.boundary],
        affectedDistricts: [...alert.area.affectedDistricts],
      },
      impact: { ...alert.impact },
    });
    this.form.markAsPristine();
  }

  toDraft(): DisasterAlertDraft {
    const { details, area, impact } = this.form.getRawValue();

    return {
      title: details.title.trim(),
      type: details.type as DisasterType,
      severity: details.severity as AlertSeverity,
      description: details.description.trim(),
      attachments: details.attachments,
      area: {
        islandWide: area.islandWide,
        scope: area.scope,
        areaName: area.areaName,
        boundary: area.boundary,
        affectedDistricts: this.form.controls.area.controls.affectedDistricts.enabled ? area.affectedDistricts : [],
      },
      immediateRequested: area.immediateRequested,
      impact: {
        estimatedPopulation: impact.estimatedPopulation,
        criticalInfrastructure: impact.criticalInfrastructure,
        displacedFamilies: impact.displacedFamilies,
        casualties: impact.casualties,
        notes: impact.notes,
      },
    };
  }
}
