export type RegistryCountStatus = 'waiting' | 'loading' | 'ready' | 'failed';

export interface AreaSummary {
  islandWide: boolean;
  landAreaSqKm: number;
  registeredPeople: number | null;
  registeredHouseholds: number | null;
  criticalInfrastructure: number | null;
  registryCountStatus: RegistryCountStatus;
  boundaryValidated: boolean;
  vertexCount: number;
}
