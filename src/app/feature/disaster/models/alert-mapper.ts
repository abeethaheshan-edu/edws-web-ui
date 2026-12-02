import { FileAttachment } from '../../../shared/models/file-attachment.model';
import {
  AlertSeverity,
  AlertStatus,
  AreaScope,
  DisasterAlert,
  DisasterAlertDraft,
  DisasterType,
  GeoPoint,
  ISLAND_WIDE_AREA_NAME,
} from './disaster-alert.model';

export function toAlert(json: Record<string, unknown>): DisasterAlert {
  const boundary = (json['boundary'] as Array<Record<string, number>>) ?? [];
  const attachments = (json['attachments'] as Array<Record<string, unknown>>) ?? [];

  return {
    id: (json['id'] as string) ?? '',
    referenceCode: (json['referenceCode'] as string) ?? '',
    title: (json['title'] as string) ?? '',
    type: (json['type'] as DisasterType) ?? DisasterType.Flood,
    severity: (json['severity'] as AlertSeverity) ?? AlertSeverity.Level1To3,
    status: (json['status'] as AlertStatus) ?? AlertStatus.Draft,
    editable: Boolean(json['editable']),
    description: (json['description'] as string) ?? '',
    attachments: attachments.map((item) => ({
      id: (item['id'] as string) ?? '',
      name: (item['name'] as string) ?? '',
      size: Number(item['size'] ?? 0),
      type: (item['type'] as string) ?? '',
    })) as FileAttachment[],
    area: {
      islandWide: Boolean(json['islandWide']),
      affectedDistricts: (json['affectedDistrictNames'] as string[] | undefined) ?? [],
      scope: (json['areaScope'] as AreaScope) ?? '',
      areaName: (json['areaName'] as string) ?? '',
      boundary: boundary.map((point) => ({ lat: point['lat'], lng: point['lng'] })) as GeoPoint[],
    },
    immediateRequested: Boolean(json['immediateRequested']),
    impact: {
      estimatedPopulation: numberOrNull(json['estimatedPopulation']),
      criticalInfrastructure: numberOrNull(json['criticalInfrastructure']),
      displacedFamilies: numberOrNull(json['displacedFamilies']),
      casualties: numberOrNull(json['casualties']),
      notes: (json['responseNotes'] as string) ?? '',
    },
    updatedAt: formatDate(json['updatedAt'] as string),
  };
}

export function toAlertRequest(draft: DisasterAlertDraft): Record<string, unknown> {
  const islandWide = draft.area.islandWide;

  return {
    title: draft.title,
    type: draft.type,
    severity: draft.severity,
    description: draft.description,
    attachments: draft.attachments.map((file) => ({
      id: file.id,
      name: file.name,
      size: file.size,
      type: file.type,
    })),
    islandWide: islandWide,
    immediateRequested: !islandWide && draft.immediateRequested,
    areaScope: islandWide ? null : draft.area.scope || null,
    areaName: islandWide ? ISLAND_WIDE_AREA_NAME : draft.area.areaName,
    boundary: islandWide ? [] : draft.area.boundary.map((point) => ({ lat: point.lat, lng: point.lng })),
    affectedDistricts: islandWide ? [] : draft.area.affectedDistricts,
    estimatedPopulation: draft.impact.estimatedPopulation,
    criticalInfrastructure: draft.impact.criticalInfrastructure,
    displacedFamilies: draft.impact.displacedFamilies,
    casualties: draft.impact.casualties,
    responseNotes: draft.impact.notes,
  };
}

function numberOrNull(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function formatDate(value: string): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-GB');
}
