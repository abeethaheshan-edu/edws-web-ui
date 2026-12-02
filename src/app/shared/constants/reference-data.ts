import { SelectOption } from '../models/user-role.model';
import { AdministrativeScope } from '../models/user-role.model';
import { ScopeFieldConfig } from '../models/user.model';

export const PROVINCES: SelectOption[] = [
  { value: 'Western', label: 'Western Province' },
  { value: 'Central', label: 'Central Province' },
  { value: 'Southern', label: 'Southern Province' },
  { value: 'Northern', label: 'Northern Province' },
  { value: 'Eastern', label: 'Eastern Province' },
  { value: 'North Western', label: 'North Western Province' },
  { value: 'North Central', label: 'North Central Province' },
  { value: 'Uva', label: 'Uva Province' },
  { value: 'Sabaragamuwa', label: 'Sabaragamuwa Province' },
];

export const DISTRICTS_BY_PROVINCE: Record<string, string[]> = {
  Western: ['Colombo', 'Gampaha', 'Kalutara'],
  Central: ['Kandy', 'Matale', 'Nuwara Eliya'],
  Southern: ['Galle', 'Matara', 'Hambantota'],
  Northern: ['Jaffna', 'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu'],
  Eastern: ['Batticaloa', 'Ampara', 'Trincomalee'],
  'North Western': ['Kurunegala', 'Puttalam'],
  'North Central': ['Anuradhapura', 'Polonnaruwa'],
  Uva: ['Badulla', 'Monaragala'],
  Sabaragamuwa: ['Ratnapura', 'Kegalle'],
};

export const DISTRICTS: SelectOption[] = Object.values(DISTRICTS_BY_PROVINCE)
  .flat()
  .map((name) => ({ value: name, label: name }));

export function districtsOf(province: string): SelectOption[] {
  const names = DISTRICTS_BY_PROVINCE[province];
  return names ? names.map((name) => ({ value: name, label: name })) : DISTRICTS;
}

export const DEPARTMENTS: SelectOption[] = [
  { value: 'Disaster Management Centre', label: 'Disaster Management Centre' },
  { value: 'Meteorology Department', label: 'Meteorology Department' },
  { value: 'Irrigation Department', label: 'Irrigation Department' },
  { value: 'District Secretariat', label: 'District Secretariat' },
  { value: 'Divisional Secretariat', label: 'Divisional Secretariat' },
  { value: 'Municipal Council', label: 'Municipal Council' },
  { value: 'Police Emergency Unit', label: 'Police Emergency Unit' },
];

const PROVINCE_FIELD: ScopeFieldConfig = {
  key: 'province',
  label: 'Province',
  type: 'select',
  placeholder: 'Select province',
  required: true,
  options: PROVINCES,
};

const DISTRICT_FIELD: ScopeFieldConfig = {
  key: 'district',
  label: 'District',
  type: 'select',
  placeholder: 'Select district',
  required: true,
  options: DISTRICTS,
};

const DS_DIVISION_FIELD: ScopeFieldConfig = {
  key: 'dsDivision',
  label: 'Divisional Secretariat',
  type: 'search',
  placeholder: 'Search divisional secretariat',
  required: true,
};

const GN_DIVISION_FIELD: ScopeFieldConfig = {
  key: 'gnDivision',
  label: 'GN Division',
  type: 'search',
  placeholder: 'Search GN division',
  required: true,
};

export const SCOPE_FIELDS: Record<AdministrativeScope, ScopeFieldConfig[]> = {
  [AdministrativeScope.National]: [],
  [AdministrativeScope.Province]: [PROVINCE_FIELD],
  [AdministrativeScope.District]: [PROVINCE_FIELD, DISTRICT_FIELD],
  [AdministrativeScope.Division]: [PROVINCE_FIELD, DISTRICT_FIELD, DS_DIVISION_FIELD],
  [AdministrativeScope.GnDivision]: [PROVINCE_FIELD, DISTRICT_FIELD, DS_DIVISION_FIELD, GN_DIVISION_FIELD],
};
