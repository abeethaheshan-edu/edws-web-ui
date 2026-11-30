export interface DashboardSummary {
  role: string;
  level: string;
  areaName: string | null;
  alertsTotal: number;
  alertsByStatus: Record<string, number>;
  alertsAwaitingMe: number;
  fieldReportsPending: number;
  citizensInMyDivision: number;
  officialsInMyArea: number;
  thirdPartiesInMyArea: number;
}
