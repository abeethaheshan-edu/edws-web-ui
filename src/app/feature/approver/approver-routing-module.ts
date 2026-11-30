import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CustomRoutes } from '../../core/models/custom-route.model';
import { ApproverFlowComponent } from './components/approver-flow/approver-flow.component';

const routes: CustomRoutes = [{ path: '', component: ApproverFlowComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ApproverRoutingModule {}
