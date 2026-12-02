import { Component, computed, EventEmitter, inject, Output } from '@angular/core';
import { Router } from '@angular/router';
import { ACCESS_ELEMENTS } from '../../../access/access-policy.model';
import { PermissionService } from '../../../access/permission.service';
import { AuthApiService } from '../../../auth/auth-api.service';
import { AuthSessionService } from '../../../auth/auth-session.service';
import { NavItem } from '../../../../shared/models/nav-item.model';
import { ISLAND_WIDE_COVERAGE } from '../../../../feature/disaster/models/disaster-alert.model';
import { AdministrativeScope, UserRole } from '../../../../shared/models/user-role.model';
import { PopupService } from '../../../../shared/popup/popup.service';
import { ToastService } from '../../../../shared/services/toast.service';

type SideNavItem = NavItem & { element?: string; roles?: string[]; hideRoles?: string[] };

@Component({
  selector: 'app-side-nav',
  standalone: false,
  templateUrl: './side-nav.component.html',
  styleUrl: './side-nav.component.scss',
})
export class SideNavComponent {
  private readonly router = inject(Router);
  private readonly popup = inject(PopupService);
  private readonly toast = inject(ToastService);
  private readonly permissions = inject(PermissionService);
  private readonly authApi = inject(AuthApiService);
  private readonly session = inject(AuthSessionService);

  @Output() closeNav = new EventEmitter<void>();

  private readonly allItems: SideNavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard', element: ACCESS_ELEMENTS.navDashboard },
    {
      label: 'Disaster Alerts',
      icon: 'alert-triangle',
      route: '/disasters',
      element: ACCESS_ELEMENTS.navDisasterAlerts,
      hideRoles: [UserRole.Reviewer, UserRole.Approver],
    },
    { label: 'User Management', icon: 'users', route: '/users', element: ACCESS_ELEMENTS.navUserManagement },
    {
      label: 'Approvals',
      icon: 'check-circle',
      route: '/approvals',
      roles: [UserRole.Reviewer, UserRole.Approver, UserRole.Admin, UserRole.ProvinceAdmin, UserRole.DistrictAdmin, UserRole.DivisionAdmin],
    },
    { label: 'Approver Flow', icon: 'shield-check', route: '/approval-flow', element: ACCESS_ELEMENTS.navApprovalFlow },
    { label: 'Field Reports', icon: 'file-text', route: '/field-reports', roles: [UserRole.FieldOfficer, UserRole.Admin, UserRole.Drawer] },
    { label: 'Citizen Registry', icon: 'user-plus', route: '/citizens', element: ACCESS_ELEMENTS.navCitizenRegistry },
    { label: 'Document Archive', icon: 'archive', route: '/documents', element: ACCESS_ELEMENTS.navDocumentArchive },
    { label: 'System Settings', icon: 'gear', route: '/settings', element: ACCESS_ELEMENTS.navSystemSettings },
  ];

  protected readonly canStartEmergencyAlert = computed(() => {
    this.permissions.policy();
    const user = this.session.user();
    return (
      user?.administrativeScope === AdministrativeScope.National &&
      this.permissions.can(ACCESS_ELEMENTS.emergencyBroadcast, 'VIEW') &&
      this.permissions.can(ACCESS_ELEMENTS.disasterAlert, 'CREATE')
    );
  });

  protected readonly items = computed(() => {
    this.permissions.policy();
    const role = this.session.user()?.role ?? '';
    return this.allItems.filter((item) => {
      if (item.hideRoles?.includes(role)) {
        return false;
      }
      if (item.roles) {
        return item.roles.includes(role);
      }
      return item.element ? this.permissions.can(item.element, 'VIEW') : false;
    });
  });

  protected onEmergencyAlert(): void {
    this.closeNav.emit();
    void this.router.navigate(['/disasters/new'], { queryParams: { coverage: ISLAND_WIDE_COVERAGE } });
  }

  protected onLogout(): void {
    this.popup
      .confirm({
        title: 'Sign out?',
        message: 'You will need your credentials to access the console again.',
        confirmText: 'Sign out',
      })
      .subscribe((confirmed) => {
        console.log('[SideNav] logout confirmed:', confirmed);

        if (confirmed) {
          this.authApi.logout();
          this.permissions.clear();
          this.toast.info('Signed out', 'Your session has ended.');
          void this.router.navigateByUrl('/auth/login');
        }
      });
  }
}
