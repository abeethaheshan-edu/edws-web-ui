export interface PoolMember {
  id: string;
  name: string;
  email: string;
  role: string;
  available: boolean;
  pendingAlerts: number;
}

export interface PoolTeam {
  level: string;
  areaId: string | null;
  areaName: string | null;
  approvers: PoolMember[];
  reviewers: PoolMember[];
  creators: PoolMember[];
  teamsBelow: PoolTeam[];
}

export interface UnassignedStep {
  alertId: string;
  referenceCode: string;
  title: string;
  stepOrder: number;
  stage: string;
  level: string;
  areaName: string | null;
}

export interface AvailabilityChange {
  userId: string;
  name: string;
  email: string;
  role: string;
  available: boolean;
  at: string;
}

export interface FlatPoolTeam {
  team: PoolTeam;
  depth: number;
}

export function flattenPoolTeam(root: PoolTeam | null): FlatPoolTeam[] {
  if (!root) {
    return [];
  }
  const flat: FlatPoolTeam[] = [];
  const walk = (team: PoolTeam, depth: number): void => {
    flat.push({ team, depth });
    for (const child of team.teamsBelow ?? []) {
      walk(child, depth + 1);
    }
  };
  walk(root, 0);
  return flat;
}
