import { Component, computed, inject } from '@angular/core';
import { AlertDraftStore } from '../../../services/alert-draft.store';
import {
  AlertSeverity,
  AREA_SCOPE_OPTIONS,
  DISASTER_TYPE_LABELS,
  DisasterType,
  SEVERITY_OPTIONS,
} from '../../../models/disaster-alert.model';
import { formatArea } from '../../../models/polygon-geometry';

interface ReviewRow {
  label: string;
  value: string;
}

@Component({
  selector: 'app-review-step',
  standalone: false,
  templateUrl: './review-step.component.html',
  styleUrl: './review-step.component.scss',
})
export class ReviewStepComponent {
  private readonly store = inject(AlertDraftStore);

  protected readonly summary = this.store.areaSummary;

  protected readonly detailRows = computed<ReviewRow[]>(() => {
    const details = this.store.form.controls.details.getRawValue();
    const severity = SEVERITY_OPTIONS.find((option) => option.value === (details.severity as AlertSeverity));

    return [
      { label: 'Alert Title', value: details.title || '—' },
      { label: 'Disaster Type', value: details.type ? DISASTER_TYPE_LABELS[details.type as DisasterType] : '—' },
      { label: 'Severity', value: severity?.label ?? '—' },
      {
        label: 'Supporting Evidence',
        value: details.attachments.length ? `${details.attachments.length} file(s)` : 'None attached',
      },
    ];
  });

  protected readonly areaRows = computed<ReviewRow[]>(() => {
    const area = this.store.form.controls.area.getRawValue();
    const scope = AREA_SCOPE_OPTIONS.find((option) => option.value === area.scope);
    const summary = this.summary();

    if (area.islandWide) {
      return [
        { label: 'Coverage', value: 'Whole island' },
        { label: 'Approval', value: 'National Approver only' },
      ];
    }

    const rows: ReviewRow[] = [
      { label: 'Coverage', value: 'Specific area' },
      { label: 'Administrative Scope', value: scope?.label ?? '—' },
      { label: 'Specific Area', value: area.areaName || '—' },
      { label: 'Selected Land Area', value: formatArea(summary.landAreaSqKm) },
      { label: 'Boundary Points', value: summary.vertexCount ? `${summary.vertexCount} points` : 'Not drawn' },
    ];

    if (this.store.choosesAffectedDistricts) {
      rows.splice(3, 0, { label: 'Affected Districts', value: area.affectedDistricts.join(', ') || '—' });
    }
    if (area.immediateRequested) {
      rows.push({ label: 'Immediate Release', value: 'Requested' });
    }
    return rows;
  });

  protected readonly impactRows = computed<ReviewRow[]>(() => {
    const impact = this.store.form.controls.impact.getRawValue();
    return [
      {
        label: 'Population Affected',
        value: impact.estimatedPopulation === null ? '—' : impact.estimatedPopulation.toLocaleString('en-US'),
      },
      { label: 'Critical Infrastructure', value: this.orDash(impact.criticalInfrastructure) },
      { label: 'Displaced Families', value: this.orDash(impact.displacedFamilies) },
      { label: 'Reported Casualties', value: this.orDash(impact.casualties) },
    ];
  });

  protected readonly description = computed(() => this.store.form.controls.details.controls.description.value);
  protected readonly notes = computed(() => this.store.form.controls.impact.controls.notes.value);

  private orDash(value: number | null): string {
    return value === null ? '—' : String(value);
  }
}
