import { AlertWorkflow } from '../../../shared/models/alert-workflow.model';

export interface InboxAlert {
  id: string;
  referenceCode: string;
  title: string;
  type: string;
  severity: string;
  status: string;
  areaName: string;
  creationLevel: string;
  islandWide: boolean;
  createdByName: string;
  submittedAt: string | null;
  updatedAt: string | null;
}

export type InboxBucket = 'ACTION' | 'WAITING' | 'DONE';

export interface InboxItem {
  alert: InboxAlert;
  workflow: AlertWorkflow;
  bucket: InboxBucket;
  stageLabel: string;
  actionLabel: string;
}

const TERMINAL_STATUSES = ['APPROVED', 'PUBLISHED', 'REJECTED', 'CLOSED'];

export function participates(workflow: AlertWorkflow): boolean {
  return workflow.myStepOrder !== null || workflow.myStage !== null || (workflow.allowedActions?.length ?? 0) > 0;
}

export function bucketOf(workflow: AlertWorkflow): InboxBucket {
  if (workflow.myTurn && (workflow.allowedActions?.length ?? 0) > 0) {
    return 'ACTION';
  }
  if (TERMINAL_STATUSES.includes(workflow.status)) {
    return 'DONE';
  }
  return 'WAITING';
}

export function stageLabelOf(workflow: AlertWorkflow): string {
  if (workflow.allowedActions?.includes('ACKNOWLEDGE')) {
    return 'Acknowledge';
  }
  if (workflow.myStage === 'REVIEW') {
    return 'Review';
  }
  if (workflow.myStage === 'APPROVAL') {
    return 'Approval';
  }
  return '—';
}

export function actionLabelOf(workflow: AlertWorkflow): string {
  const actions = workflow.allowedActions ?? [];
  if (actions.includes('ACKNOWLEDGE')) {
    return 'Acknowledge';
  }
  if (workflow.myStage === 'REVIEW') {
    return 'Review';
  }
  if (actions.includes('APPROVE')) {
    return 'Approve';
  }
  return 'Open';
}

export function toInboxItem(alert: InboxAlert, workflow: AlertWorkflow): InboxItem {
  return {
    alert,
    workflow,
    bucket: bucketOf(workflow),
    stageLabel: stageLabelOf(workflow),
    actionLabel: actionLabelOf(workflow),
  };
}
