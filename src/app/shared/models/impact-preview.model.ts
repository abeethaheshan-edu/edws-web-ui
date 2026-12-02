export interface RegisteredHome {
  lat: number;
  lng: number;
  insideBoundary: boolean;
}

export interface ImpactPreview {
  registeredPeople: number;
  households: number;
  properties: number;
  criticalPlaces: number;
  areaSqKm: number;
  districtNames: string[];
  homes: RegisteredHome[];
}

type Json = Record<string, unknown>;

const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

export function toImpactPreview(json: Json): ImpactPreview {
  const thirdParties = (json['thirdParties'] as Json[] | undefined) ?? [];
  const districts = (json['byDistrict'] as Json[] | undefined) ?? [];
  const homes = (json['homes'] as Json[] | undefined) ?? [];

  return {
    registeredPeople: count(json['people']),
    households: count(json['households']),
    properties: count(json['properties']),
    criticalPlaces: thirdParties.filter((party) => party['insideAffectedArea'] === true).length,
    areaSqKm: count(json['areaSquareKm']),
    districtNames: districts
      .filter((district) => typeof district['areaId'] === 'string')
      .map((district) => district['areaName'] as string),
    homes: homes
      .filter((home) => typeof home['lat'] === 'number' && typeof home['lng'] === 'number')
      .map((home) => ({
        lat: home['lat'] as number,
        lng: home['lng'] as number,
        insideBoundary: home['insideBoundary'] === true,
      })),
  };
}
