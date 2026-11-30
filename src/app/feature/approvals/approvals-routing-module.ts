import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CustomRoutes } from '../../core/models/custom-route.model';
import { ApprovalInboxComponent } from './components/approval-inbox/approval-inbox.component';
import { ApprovalReviewComponent } from './components/approval-review/approval-review.component';

const routes: CustomRoutes = [
  { path: '', component: ApprovalInboxComponent },
  { path: ':alertId', component: ApprovalReviewComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ApprovalsRoutingModule {}
