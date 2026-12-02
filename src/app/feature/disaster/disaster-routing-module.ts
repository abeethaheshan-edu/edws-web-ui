import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { accessGuard } from '../../core/access/access.guard';
import { ACCESS_ELEMENTS } from '../../core/access/access-policy.model';
import { CustomRoutes } from '../../core/models/custom-route.model';
import { AlertListComponent } from './components/alert-list/alert-list.component';
import { AlertWizardComponent } from './components/alert-wizard/alert-wizard.component';
import { AlertWorkflowComponent } from './components/alert-workflow/alert-workflow.component';

const routes: CustomRoutes = [
  { path: '', component: AlertListComponent },
  {
    path: 'new',
    component: AlertWizardComponent,
    canActivate: [accessGuard],
    data: { accessControlElements: [ACCESS_ELEMENTS.disasterAlert], actions: ['CREATE'] },
  },
  {
    path: ':id/edit',
    component: AlertWizardComponent,
    canActivate: [accessGuard],
    data: { accessControlElements: [ACCESS_ELEMENTS.disasterAlert], actions: ['EDIT'] },
  },
  { path: ':alertId/workflow', component: AlertWorkflowComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DisasterRoutingModule {}
