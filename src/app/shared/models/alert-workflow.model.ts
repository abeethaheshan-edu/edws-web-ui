export interface StepPerson {
  id: string;
  name: string;
  email: string;
}

export interface AlertStep {
  order: number;
  stage: string;
  role: string;
  level: string;
  areaName: string | null;
  status: string;
  current: boolean;
  dependsOn: number | null;
  assignee: StepPerson | null;
  assignedAt: string | null;
  waitingForAdmin: boolean;
  candidates: StepPerson[];
  actedBy: StepPerson | null;
  actedAt: string | null;
  comment: string | null;
}

export interface AlertAcknowledgement {
  userId: string;
  name: string;
  email: string;
  role: string;
  dsDivisionId: string | null;
  dsDivisionName: string | null;
  acknowledged: boolean;
  at: string | null;
}

export interface AlertRecord {
  action: string;
  stepOrder: number | null;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  actorLevel: string | null;
  actorArea: string | null;
  note: string | null;
  responsibleName: string | null;
  responsibleEmail: string | null;
  at: string;
}

export interface AlertWorkflow {
  alertId: string;
  referenceCode: string;
  status: string;
  creationLevel: string;
  islandWide: boolean;
  immediate: boolean;
  createdBy: StepPerson | null;
  steps: AlertStep[];
  activeStepOrders: number[];
  myStepOrder: number | null;
  myStage: string | null;
  myTurn: boolean;
  allowedActions: string[];
  revisionNote: string | null;
  revisionRequestedBy: StepPerson | null;
  revisionResponsible: StepPerson | null;
  rejectReason: string | null;
  rejectedBy: StepPerson | null;
  submittedAt: string | null;
  releasedAt: string | null;
  acknowledgements: AlertAcknowledgement[];
  records: AlertRecord[];
}

export interface AlertHeader {
  id: string;
  referenceCode: string;
  title: string;
  type: string;
  severity: string;
  areaScope: string | null;
  areaName: string | null;
  creationLevel: string | null;
  islandWide: boolean;
  immediateRequested: boolean;
}

export interface AlertDocumentInfo {
  alertId: string;
  referenceCode: string;
  pageCount: number;
  finalDocument: boolean;
  pageImagePaths: string[];
  pdfPath: string | null;
}

export const ALERT_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending',
  WAITING_FOR_APPROVER: 'Waiting for Approver',
  REVISION_REQUESTED: 'Revision Requested',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CLOSED: 'Closed',
  PENDING_REVIEW: 'Pending',
  PUBLISHED: 'Approved',
};

export const ALERT_STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  DRAFT: 'neutral',
  PENDING: 'warning',
  WAITING_FOR_APPROVER: 'warning',
  REVISION_REQUESTED: 'info',
  APPROVED: 'success',
  REJECTED: 'danger',
  CLOSED: 'neutral',
  PENDING_REVIEW: 'warning',
  PUBLISHED: 'success',
};

export const STEP_STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  WAITING: 'neutral',
  PENDING: 'warning',
  APPROVED: 'success',
  REVISION_REQUESTED: 'info',
};

export const ACTION_LABELS: Record<string, string> = {
  SUBMIT: 'Submit for approval',
  APPROVE: 'Approve',
  REQUEST_REVISION: 'Request revision',
  REJECT: 'Reject',
  ACKNOWLEDGE: 'Acknowledge',
  IMMEDIATE_CHANGED: 'Release route changed',
};

export function stepTitle(step: AlertStep): string {
  const stage = step.stage === 'REVIEW' ? 'Review' : 'Approval';
  return `${stage} · ${step.areaName || 'National'}`;
}
