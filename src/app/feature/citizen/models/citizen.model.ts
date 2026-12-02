export interface CitizenMember {
  fullName: string;
  nic: string;
  phone: string;
  email: string;
}

export interface CitizenProperty {
  houseNo: string;
  city: string;
  streetAddress1: string;
  streetAddress2: string;
  category: string;
  categoryOther: string;
  province: string;
  district: string;
  latitude: number | null;
  longitude: number | null;
  primary: boolean;
}

export interface CitizenFormValue {
  gnDivision: string;
  gnOfficerName: string;
  province: string;
  district: string;
  fullName: string;
  nic: string;
  phone: string;
  secondaryPhone: string;
  email: string;
  properties: CitizenProperty[];
  members: CitizenMember[];
}

export interface Citizen {
  id: string;
  email: string;
  status: string;
  signedIn: boolean;
  fullName: string;
  nic: string;
  phone: string;
  secondaryPhone: string;
  city: string;
  gnDivision: string;
  district: string;
  province: string;
  properties: CitizenProperty[];
  members: CitizenMember[];
  memberCount: number;
  propertyCount: number;
}

export const PROPERTY_CATEGORIES = [
  { value: 'HOUSE', label: 'House' },
  { value: 'BUSINESS', label: 'Business' },
  { value: 'OTHER', label: 'Other' },
];

type Json = Record<string, unknown>;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

function toProperty(json: Json, primary: boolean): CitizenProperty {
  return {
    houseNo: text(json['houseNo']),
    city: text(json['city']),
    streetAddress1: text(json['streetAddress1']),
    streetAddress2: text(json['streetAddress2']),
    category: text(json['category']) || 'HOUSE',
    categoryOther: text(json['categoryOther']),
    province: text(json['province']),
    district: text(json['district']),
    latitude: typeof json['latitude'] === 'number' ? (json['latitude'] as number) : null,
    longitude: typeof json['longitude'] === 'number' ? (json['longitude'] as number) : null,
    primary,
  };
}

function toMember(json: Json): CitizenMember {
  return {
    fullName: text(json['fullName']),
    nic: text(json['nic']),
    phone: text(json['phone']),
    email: text(json['email']),
  };
}

export function toCitizen(json: Json): Citizen {
  const home = (json['address'] as Json | null) ?? null;
  const others = ((json['properties'] as Json[]) ?? []).map((item) => toProperty(item, false));
  const members = ((json['members'] as Json[]) ?? []).map(toMember);

  return {
    id: text(json['id']),
    email: text(json['email']),
    status: text(json['status']),
    signedIn: Boolean(json['signedIn']),
    fullName: text(json['fullName']),
    nic: text(json['nic']),
    phone: text(json['phone']),
    secondaryPhone: text(json['secondaryPhone']),
    city: home ? text(home['city']) : '',
    gnDivision: text(json['gnDivisionName']),
    district: text(json['districtName']),
    province: text(json['provinceName']),
    properties: home ? [toProperty(home, true), ...others] : others,
    members,
    memberCount: typeof json['memberCount'] === 'number' ? (json['memberCount'] as number) : members.length,
    propertyCount:
      typeof json['propertyCount'] === 'number' ? (json['propertyCount'] as number) : others.length + (home ? 1 : 0),
  };
}
