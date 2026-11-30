export interface InvitationPreview {
  email: string;
  fullName: string;
  role: string;
  administrativeScope: string;
  provinceName: string | null;
  districtName: string | null;
  dsDivisionName: string | null;
  gnDivisionName: string | null;
  invitedBy: string;
  expiresAt: string;
}

export interface AcceptInvitationPayload {
  fullName: string;
  telephone: string;
  password: string;
  confirmPassword: string;
}

const ROLE_TITLES: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrator',
  ADMIN: 'National Admin',
  PROVINCE_ADMIN: 'Province Admin',
  DISTRICT_ADMIN: 'District Admin',
  DIVISION_ADMIN: 'Divisional Secretariat Admin',
  APPROVER: 'Approver',
  REVIEWER: 'Reviewer',
  DRAWER: 'Creator',
  GN_OFFICER: 'Grama Niladhari Officer',
  FIELD_OFFICER: 'Field Officer',
  USER: 'Citizen',
};

const SCOPE_TITLES: Record<string, string> = {
  NATIONAL: 'National',
  PROVINCE: 'Province',
  DISTRICT: 'District',
  DIVISION: 'Divisional Secretariat',
  GN_DIVISION: 'GN Division',
};

export function invitationRoleTitle(role: string): string {
  return ROLE_TITLES[role] ?? role;
}

export function invitationScopeTitle(scope: string): string {
  return SCOPE_TITLES[scope] ?? scope;
}

export function invitationAreaLine(preview: InvitationPreview): string {
  const parts = [
    preview.provinceName,
    preview.districtName,
    preview.dsDivisionName,
    preview.gnDivisionName,
  ].filter((part): part is string => !!part && part.trim().length > 0);
  return parts.length ? parts.join(' / ') : 'Island-wide';
}
