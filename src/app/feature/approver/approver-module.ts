import { NgModule } from '@angular/core';

import { SharedModule } from '../../shared/shared-module';
import { ApproverRoutingModule } from './approver-routing-module';
import { ApproverFlowComponent } from './components/approver-flow/approver-flow.component';

@NgModule({
  declarations: [ApproverFlowComponent],
  imports: [SharedModule, ApproverRoutingModule],
})
export class ApproverModule {}
