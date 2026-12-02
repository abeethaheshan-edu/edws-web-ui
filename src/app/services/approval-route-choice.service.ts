import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  MessagePopupComponent,
  MessagePopupData,
} from '../shared/popup/components/message-popup/message-popup.component';
import { POPUP_CANCEL } from '../shared/popup/popup.model';
import { PopupService } from '../shared/popup/popup.service';

export type ApprovalRoute = 'RELEASE_NOW' | 'NORMAL_ROUTE';

@Injectable({ providedIn: 'root' })
export class ApprovalRouteChoiceService {
  private readonly popup = inject(PopupService);

  chooseRoute(): Observable<ApprovalRoute | null> {
    return this.popup
      .open<MessagePopupData, string>(MessagePopupComponent, {
        title: 'The Drawer asked for immediate release',
        variant: 'warning',
        size: 'md',
        data: {
          message: 'Choose how this alert continues after your approval.',
          details: [
            'Approve and release now: citizens get the alert at once. Province and district admins only acknowledge it.',
            'Approve, normal route: the affected provinces and districts approve it before release.',
          ],
        },
        actions: [
          { id: POPUP_CANCEL, label: 'Cancel', variant: 'outline' },
          { id: 'normal-route', label: 'Approve, normal route', variant: 'primary', result: 'NORMAL_ROUTE' },
          { id: 'release-now', label: 'Approve and release now', variant: 'danger', result: 'RELEASE_NOW' },
        ],
      })
      .afterClosed()
      .pipe(map((result) => (result === 'RELEASE_NOW' || result === 'NORMAL_ROUTE' ? result : null)));
  }
}
