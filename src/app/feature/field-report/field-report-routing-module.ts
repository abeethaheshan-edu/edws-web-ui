import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CustomRoutes } from '../../core/models/custom-route.model';
import { FieldReportPageComponent } from './components/field-report-page/field-report-page.component';

const routes: CustomRoutes = [{ path: '', component: FieldReportPageComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class FieldReportRoutingModule {}
