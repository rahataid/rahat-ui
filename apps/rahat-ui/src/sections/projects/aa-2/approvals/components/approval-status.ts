import { ApprovalRequest } from '@rahat-ui/query';

export type ApprovalState = 'WAITING' | 'APPROVED' | 'STARTED' | 'REJECTED';

export const approvalState = (request: ApprovalRequest): ApprovalState => {
  if (request.status === 'REJECTED') return 'REJECTED';
  if (request.status === 'PENDING') return 'WAITING';
  return request.executedAt ? 'STARTED' : 'APPROVED';
};

export const APPROVAL_BADGE_STYLES: Record<ApprovalState, string> = {
  WAITING: 'bg-orange-100 text-orange-600',
  APPROVED: 'bg-green-100 text-green-600',
  STARTED: 'bg-blue-100 text-blue-600',
  REJECTED: 'bg-red-100 text-red-600',
};

export const APPROVAL_STATE_KEYS: Record<ApprovalState, string> = {
  WAITING: 'STATE_WAITING',
  APPROVED: 'STATE_APPROVED',
  STARTED: 'STATE_STARTED',
  REJECTED: 'STATE_REJECTED',
};

export const isCleared = (request: ApprovalRequest, layerCount: number) =>
  request.status === 'APPROVED' &&
  (!!request.executedAt || request.approvedLevels >= layerCount);
