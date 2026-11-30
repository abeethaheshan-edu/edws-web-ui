export enum UserRole {
  SuperAdmin = 'SUPER_ADMIN',
  Admin = 'ADMIN',
  ProvinceAdmin = 'PROVINCE_ADMIN',
  DistrictAdmin = 'DISTRICT_ADMIN',
  DivisionAdmin = 'DIVISION_ADMIN',
  Approver = 'APPROVER',
  Reviewer = 'REVIEWER',
  Drawer = 'DRAWER',
  GnOfficer = 'GN_OFFICER',
  FieldOfficer = 'FIELD_OFFICER',
  Citizen = 'USER',
}

export enum AdministrativeScope {
  National = 'NATIONAL',
  Province = 'PROVINCE',
  District = 'DISTRICT',
  Division = 'DIVISION',
  GnDivision = 'GN_DIVISION',
}

export enum UserStatus {
  Active = 'ACTIVE',
  Pending = 'PENDING',
  Suspended = 'SUSPENDED',
}

export interface SelectOption<T = string> {
  value: T;
  label: string;
  description?: string;
}

export const ACCESS_ROLE_OPTIONS: SelectOption<UserRole>[] = [
  { value: UserRole.Admin, label: 'National Admin', description: 'Head office administration and immediate alerts' },
  { value: UserRole.ProvinceAdmin, label: 'Province Admin', description: 'Runs one province office and its team' },
  { value: UserRole.DistrictAdmin, label: 'District Admin', description: 'Runs one district office and its team' },
  { value: UserRole.DivisionAdmin, label: 'Divisional Secretariat Admin', description: 'Runs one DS division' },
  { value: UserRole.Approver, label: 'Approver', description: 'Approves alerts in the pool for a level' },
  { value: UserRole.Reviewer, label: 'Reviewer', description: 'Reviews and validates alert data' },
  { value: UserRole.Drawer, label: 'Creator', description: 'Draws the danger area and drafts the alert' },
  { value: UserRole.GnOfficer, label: 'Grama Niladhari Officer', description: 'Registers citizens in a GN division' },
  { value: UserRole.FieldOfficer, label: 'Field Officer', description: 'Submits ground data from the field' },
];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.SuperAdmin]: 'Super Administrator',
  [UserRole.Admin]: 'National Admin',
  [UserRole.ProvinceAdmin]: 'Province Admin',
  [UserRole.DistrictAdmin]: 'District Admin',
  [UserRole.DivisionAdmin]: 'Divisional Secretariat Admin',
  [UserRole.Approver]: 'Approver',
  [UserRole.Reviewer]: 'Reviewer',
  [UserRole.Drawer]: 'Creator',
  [UserRole.GnOfficer]: 'Grama Niladhari Officer',
  [UserRole.FieldOfficer]: 'Field Officer',
  [UserRole.Citizen]: 'Citizen',
};

export const ADMINISTRATIVE_SCOPE_OPTIONS: SelectOption<AdministrativeScope>[] = [
  { value: AdministrativeScope.National, label: 'National' },
  { value: AdministrativeScope.Province, label: 'Province' },
  { value: AdministrativeScope.District, label: 'District' },
  { value: AdministrativeScope.Division, label: 'Divisional Secretariat' },
  { value: AdministrativeScope.GnDivision, label: 'GN Division' },
];

export const ADMINISTRATIVE_SCOPE_LABELS: Record<AdministrativeScope, string> = {
  [AdministrativeScope.National]: 'National',
  [AdministrativeScope.Province]: 'Province',
  [AdministrativeScope.District]: 'District',
  [AdministrativeScope.Division]: 'Divisional Secretariat',
  [AdministrativeScope.GnDivision]: 'GN Division',
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  [UserStatus.Active]: 'Active',
  [UserStatus.Pending]: 'Pending',
  [UserStatus.Suspended]: 'Suspended',
};

export const USER_STATUS_TONE: Record<UserStatus, 'success' | 'warning' | 'danger'> = {
  [UserStatus.Active]: 'success',
  [UserStatus.Pending]: 'warning',
  [UserStatus.Suspended]: 'danger',
};
