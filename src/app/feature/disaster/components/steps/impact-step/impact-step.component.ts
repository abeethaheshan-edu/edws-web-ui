import { Component, effect, inject } from '@angular/core';
import { AlertDraftStore } from '../../../services/alert-draft.store';

@Component({
  selector: 'app-impact-step',
  standalone: false,
  templateUrl: './impact-step.component.html',
  styleUrl: './impact-step.component.scss',
})
export class ImpactStepComponent {
  private readonly store = inject(AlertDraftStore);

  protected readonly form = this.store.form.controls.impact;
  protected readonly summary = this.store.areaSummary;

  constructor() {
    effect(() => {
      if (this.summary().registryCountStatus === 'ready') {
        this.applyRegistryCounts(true);
      }
    });
  }

  protected applyRegistryCounts(onlyEmptyFields = false): void {
    const { registeredPeople, criticalInfrastructure, registryCountStatus } = this.summary();
    if (registryCountStatus !== 'ready') {
      return;
    }

    const population = this.form.controls.estimatedPopulation;
    const infrastructure = this.form.controls.criticalInfrastructure;

    if (!onlyEmptyFields || (population.pristine && population.value === null)) {
      population.setValue(registeredPeople);
    }
    if (!onlyEmptyFields || (infrastructure.pristine && infrastructure.value === null)) {
      infrastructure.setValue(criticalInfrastructure);
    }
  }
}
