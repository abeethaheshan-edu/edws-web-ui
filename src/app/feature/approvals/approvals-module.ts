import { NgModule } from '@angular/core';

import { SharedModule } from '../../shared/shared-module';
import { ApprovalsRoutingModule } from './approvals-routing-module';
import { ApprovalActionBarComponent } from './components/approval-action-bar/approval-action-bar.component';
import { ApprovalInboxComponent } from './components/approval-inbox/approval-inbox.component';
import { ApprovalReviewComponent } from './components/approval-review/approval-review.component';
import { ApprovalSummaryPanelComponent } from './components/approval-summary-panel/approval-summary-panel.component';
import { AlertDocumentViewerComponent } from './components/alert-document-viewer/alert-document-viewer.component';

@NgModule({
  declarations: [
    ApprovalInboxComponent,
    ApprovalReviewComponent,
    ApprovalSummaryPanelComponent,
    AlertDocumentViewerComponent,
    ApprovalActionBarComponent,
  ],
  imports: [SharedModule, ApprovalsRoutingModule],
})
export class ApprovalsModule {}
