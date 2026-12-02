import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { AuthSessionService } from '../../../../../core/auth/auth-session.service';
import { DISTRICTS, districtsOf, PROVINCES } from '../../../../../shared/constants/reference-data';
import { AdministrativeScope, SelectOption } from '../../../../../shared/models/user-role.model';
import { SRI_LANKA_CENTER } from '../../../data/mock-alerts';
import { AreaLocation, findAreaLocation } from '../../../data/sri-lanka-areas';
import { AREA_SCOPE_OPTIONS, AreaScope, GeoPoint } from '../../../models/disaster-alert.model';
import { formatArea } from '../../../models/polygon-geometry';
import { AlertDraftStore } from '../../../services/alert-draft.store';

@Component({
  selector: 'app-area-step',
  standalone: false,
  templateUrl: './area-step.component.html',
  styleUrl: './area-step.component.scss',
})
export class AreaStepComponent {
  private readonly store = inject(AlertDraftStore);
  private readonly session = inject(AuthSessionService);

  protected readonly form = this.store.form.controls.area;
  protected readonly scopeOptions = AREA_SCOPE_OPTIONS;
  protected readonly summary = this.store.areaSummary;
  protected readonly mapCenter = SRI_LANKA_CENTER;

  protected readonly boundary = signal<GeoPoint[]>(this.form.controls.boundary.value);
  protected readonly focus = signal<AreaLocation | null>(
    findAreaLocation(this.form.controls.scope.value, this.form.controls.areaName.value),
  );

  protected readonly choosesAffectedDistricts = this.store.choosesAffectedDistricts;
  protected readonly registeredHomes = this.store.registeredHomes;
  protected readonly homesInside = computed(() => this.registeredHomes().filter((home) => home.insideBoundary).length);

  protected readonly selectedDistricts = toSignal(this.form.controls.affectedDistricts.valueChanges, {
    initialValue: this.form.controls.affectedDistricts.value,
  });

  protected readonly districtChoices = computed<SelectOption[]>(() => {
    const selected = this.selectedDistricts();
    return this.store
      .allowedDistrictNames()
      .filter((name) => !selected.includes(name))
      .map((name) => ({ value: name, label: name }));
  });

  protected readonly isNationalDrawer = computed(
    () => this.session.user()?.administrativeScope === AdministrativeScope.National,
  );

  protected readonly islandWide = toSignal(this.form.controls.islandWide.valueChanges, {
    initialValue: this.form.controls.islandWide.value,
  });

  private readonly scope = toSignal(this.form.controls.scope.valueChanges, {
    initialValue: this.form.controls.scope.value,
  });

  protected readonly areaOptions = computed<SelectOption[] | null>(() => {
    switch (this.scope()) {
      case AreaScope.Province:
        return PROVINCES;
      case AreaScope.District:
        return DISTRICTS.map((district) => ({ value: `${district.label} District`, label: `${district.label} District` }));
      default:
        return null;
    }
  });

  protected readonly boundaryMessages = {
    boundaryRequired: 'Draw the affected area on the map before continuing.',
    boundaryIncomplete: 'The boundary needs at least 3 points that enclose an area.',
  };

  protected readonly formatArea = formatArea;

  protected registryValue(value: number | null): string {
    switch (this.summary().registryCountStatus) {
      case 'loading':
        return '…';
      case 'ready':
        return (value ?? 0).toLocaleString('en-US');
      default:
        return '—';
    }
  }

  protected onBoundaryChange(points: GeoPoint[]): void {
    this.boundary.set(points);
    this.form.controls.boundary.setValue(points);
    this.form.controls.boundary.markAsDirty();
    this.form.controls.boundary.markAsTouched();
  }

  protected onScopeChange(): void {
    this.form.controls.areaName.setValue('');
    this.focus.set(null);
  }

  protected onAreaSelect(areaName: string): void {
    const scope = this.form.controls.scope.value;
    this.focus.set(findAreaLocation(scope, areaName));

    if (scope === AreaScope.District && areaName) {
      this.store.setAffectedDistricts([areaName.replace(/\s+district$/i, '')]);
    }
    if (scope === AreaScope.Province && areaName) {
      this.store.setAffectedDistricts(districtsOf(areaName).map((district) => district.value));
    }
  }

  protected addDistrict(event: Event): void {
    const picker = event.target as HTMLSelectElement;
    if (picker.value) {
      this.store.setAffectedDistricts([...this.form.controls.affectedDistricts.value, picker.value]);
    }
    picker.value = '';
  }

  protected removeDistrict(districtName: string): void {
    this.store.setAffectedDistricts(
      this.form.controls.affectedDistricts.value.filter((selected) => selected !== districtName),
    );
  }
}
