import { Component, computed, EventEmitter, inject, Output, signal } from '@angular/core';
import { AuthSessionService } from '../../../auth/auth-session.service';
import { ApiError } from '../../../net/api-error.model';
import { ApprovalPoolService } from '../../../../services/approval-pool.service';
import { UserRole } from '../../../../shared/models/user-role.model';
import { ToastService } from '../../../../shared/services/toast.service';

const AVAILABILITY_ROLES: string[] = [
  UserRole.Approver,
  UserRole.Reviewer,
  UserRole.Drawer,
  UserRole.Admin,
  UserRole.ProvinceAdmin,
  UserRole.DistrictAdmin,
];

@Component({
  selector: 'app-main-nav',
  standalone: false,
  templateUrl: './main-nav.component.html',
  styleUrl: './main-nav.component.scss',
})
export class MainNavComponent {
  private readonly toast = inject(ToastService);
  private readonly session = inject(AuthSessionService);
  private readonly pool = inject(ApprovalPoolService);

  @Output() menuToggle = new EventEmitter<void>();

  protected readonly currentUser = this.session.user;
  protected readonly unreadCount = 3;
  protected readonly togglingAvailability = signal(false);

  protected readonly canToggleAvailability = computed(() =>
    AVAILABILITY_ROLES.includes(this.currentUser()?.role ?? ''),
  );

  protected readonly available = computed(() => this.currentUser()?.available ?? false);

  protected onNotifications(): void {
    this.toast.info('Notifications', `You have ${this.unreadCount} unread alerts.`);
  }

  protected toggleAvailability(): void {
    if (this.togglingAvailability()) {
      return;
    }

    const next = !this.available();
    this.togglingAvailability.set(true);

    this.pool.setMyAvailability(next).subscribe({
      next: (value) => {
        this.togglingAvailability.set(false);
        this.session.setAvailability(value);
        this.toast.info(value ? 'You are available' : 'You are away', value
          ? 'New alerts can be assigned to you.'
          : 'Pending steps return to the pool while you are away.');
      },
      error: (error: ApiError) => {
        this.togglingAvailability.set(false);
        this.toast.error('Could not change availability', error?.message ?? 'Please try again.');
      },
    });
  }
}
