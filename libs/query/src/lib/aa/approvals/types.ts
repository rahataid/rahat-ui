export type ApprovalEntityType = 'PAYOUT' | 'DISBURSEMENT';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ApprovalDecision {
  level: number;
  label: string;
  permission: string;
  verdict: 'APPROVED' | 'REJECTED';
  note?: string | null;
  decidedById: number;
  decidedByName?: string | null;
  createdAt: string;
}

export interface ApprovalLayerRef {
  level: number;
  label: string;
  role?: string;
}

export interface ApprovalRequest {
  uuid: string;
  entityType: ApprovalEntityType;
  entityUuid: string;
  status: ApprovalStatus;
  approvedLevels: number;
  executedAt?: string | null;
  rejectedAt?: string | null;
  requestedById?: number | null;
  requestedByName?: string | null;
  createdAt: string;
  decisions?: ApprovalDecision[];
  layerCount?: number;
  layers?: ApprovalLayerRef[];
  entitySummary?: Record<string, unknown> | null;
  viewer?: { canSign: boolean; isLayerApprover: boolean };
}

export interface ApprovalFlowLayer {
  label: string;
  role: string;
  notifyEmails: string[];
}

export interface ApprovalFlowSettings {
  enabledFor: Partial<Record<ApprovalEntityType, boolean>>;
  layers: ApprovalFlowLayer[];
}

export type ApprovalRef =
  | { uuid: string }
  | { entityType: ApprovalEntityType; entityUuid: string };

export interface ApprovalListFilters {
  entityType?: ApprovalEntityType;
  status?: ApprovalStatus;
  waitingLevel?: number;
  entityUuids?: string[];
  page?: number;
  perPage?: number;
}
