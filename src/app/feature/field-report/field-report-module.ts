import { NgModule } from '@angular/core';

import { SharedModule } from '../../shared/shared-module';
import { FieldReportRoutingModule } from './field-report-routing-module';
import { FieldReportPageComponent } from './components/field-report-page/field-report-page.component';

@NgModule({
  declarations: [FieldReportPageComponent],
  imports: [SharedModule, FieldReportRoutingModule],
})
export class FieldReportModule {}
