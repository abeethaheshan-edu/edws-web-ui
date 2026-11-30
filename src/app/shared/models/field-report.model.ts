export interface ObservationPoint {
  lat: number | null;
  lng: number | null;
  note: string | null;
}

export interface FieldReport {
  id: string;
  title: string;
  description: string;
  type: string | null;
  latitude: number | null;
  longitude: number | null;
  observationPoints: ObservationPoint[];
  imagePaths: string[];
  status: string;
  submittedById: string;
  submittedByName: string;
  reviewedByName: string | null;
  reviewNote: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
}

export interface FieldReportRequest {
  title: string;
  description: string;
  type: string;
  location: { latitude: number; longitude: number } | null;
  observationPoints: ObservationPoint[];
}

export const FIELD_REPORT_STATUS_LABELS: Record<string, string> = {
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export const FIELD_REPORT_STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  SUBMITTED: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

export const DISASTER_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'FLOOD', label: 'Flood' },
  { value: 'LANDSLIDE', label: 'Landslide' },
  { value: 'CYCLONE', label: 'Cyclone' },
  { value: 'DROUGHT', label: 'Drought' },
  { value: 'TSUNAMI', label: 'Tsunami' },
  { value: 'WILDFIRE', label: 'Wildfire' },
];

export function toFieldReport(json: Record<string, unknown>): FieldReport {
  return {
    id: (json['id'] as string) ?? '',
    title: (json['title'] as string) ?? '',
    description: (json['description'] as string) ?? '',
    type: (json['type'] as string) ?? null,
    latitude: (json['latitude'] as number) ?? null,
    longitude: (json['longitude'] as number) ?? null,
    observationPoints: (json['observationPoints'] as ObservationPoint[]) ?? [],
    imagePaths: (json['imagePaths'] as string[]) ?? [],
    status: (json['status'] as string) ?? 'SUBMITTED',
    submittedById: (json['submittedById'] as string) ?? '',
    submittedByName: (json['submittedByName'] as string) ?? '',
    reviewedByName: (json['reviewedByName'] as string) ?? null,
    reviewNote: (json['reviewNote'] as string) ?? null,
    submittedAt: (json['submittedAt'] as string) ?? null,
    reviewedAt: (json['reviewedAt'] as string) ?? null,
  };
}
