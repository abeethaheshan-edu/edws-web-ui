import { AdministrativeScope, UserRole, UserStatus } from '../../../shared/models/user-role.model';
import { SystemUser, UserFormValue } from '../../../shared/models/user.model';

export function toOfficial(json: Record<string, unknown>): SystemUser {
  const profile = (json['profile'] as Record<string, unknown>) ?? {};
  const adminProfile = (json['adminProfile'] as Record<string, unknown>) ?? {};
  const pick = (...keys: string[]): string | undefined => {
    for (const key of keys) {
      const value = (json[key] as string) ?? (adminProfile[key] as string);
      if (value) {
        return value;
      }
    }
    return undefined;
  };

  return {
    id: (json['id'] as string) ?? '',
    fullName: (json['fullName'] as string) ?? (profile['fullName'] as string) ?? '',
    email: (json['email'] as string) ?? '',
    telephone: (json['telephone'] as string) ?? (profile['phone'] as string) ?? '',
    department: pick('department') ?? '',
    role: (json['role'] as UserRole) ?? UserRole.Reviewer,
    scope: (pick('administrativeScope') as AdministrativeScope) ?? AdministrativeScope.District,
    status: (json['status'] as UserStatus) ?? UserStatus.Pending,
    officeAddress: pick('officeAddress') ?? '',
    scopeDetails: {
      province: pick('provinceName', 'province'),
      district: pick('districtName', 'district'),
      dsDivision: pick('dsDivisionName', 'dsDivision'),
      gnDivision: pick('gnDivisionName', 'gnDivision'),
    },
    lastActiveAt: (json['lastActiveAt'] as string) ?? 'Invitation pending',
    lastKnownIp: (json['lastKnownIp'] as string) ?? '-',
    reportsToAdminId: pick('reportsToAdminId') ?? null,
  };
}

export function toOfficialRequest(value: UserFormValue): Record<string, unknown> {
  return {
    fullName: value.fullName,
    email: value.email,
    telephone: value.telephone,
    department: value.department,
    role: value.role || null,
    administrativeScope: value.scope || null,
    officeAddress: value.officeAddress,
    reportsToAdminId: value.reportsToAdminId || null,
    province: value.scopeDetails.province ?? null,
    district: value.scopeDetails.district ?? null,
    dsDivision: value.scopeDetails.dsDivision ?? null,
    gnDivision: value.scopeDetails.gnDivision ?? null,
  };
}
