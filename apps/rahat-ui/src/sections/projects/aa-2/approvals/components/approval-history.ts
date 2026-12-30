import type {
  ApprovalDecision,
  ApprovalLayerRef,
  ApprovalRequest,
} from '@rahat-ui/query';

export type DisplayLayer = ApprovalLayerRef & { removed?: boolean };

export type StepState = 'APPROVED' | 'REJECTED' | 'WAITING' | 'NOT_REACHED';

export type ApprovalHistoryEntry =
  | {
      kind: 'DECISION';
      decision: ApprovalDecision;
      layer?: ApprovalLayerRef;
      removed: boolean;
    }
  | {
      kind: 'PENDING';
      layer: ApprovalLayerRef;
      requested: boolean;
      since: string;
    };

export const stepState = (
  request: ApprovalRequest | undefined,
  decisions: ApprovalDecision[],
  level: number,
): StepState => {
  const decision = decisions.find((d) => d.level === level);
  if (decision) return decision.verdict;
  if (request?.status === 'PENDING' && level === request.approvedLevels + 1) {
    return 'WAITING';
  }
  return 'NOT_REACHED';
};

export const approvalHistory = (
  request: ApprovalRequest | undefined,
  layers: DisplayLayer[],
  decisions: ApprovalDecision[],
): ApprovalHistoryEntry[] => {
  if (!request) return [];
  const signed = [...decisions].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  const entries: ApprovalHistoryEntry[] = signed.map((decision) => ({
    kind: 'DECISION',
    decision,
    layer: layers.find((layer) => layer.level === decision.level),
    removed: !!layers.find((layer) => layer.level === decision.level)?.removed,
  }));

  const waiting =
    request.status === 'PENDING'
      ? layers.find((layer) => layer.level === request.approvedLevels + 1)
      : undefined;
  if (waiting) {
    const requested = request.approvedLevels === 0;
    entries.push({
      kind: 'PENDING',
      layer: waiting,
      requested,
      since: requested
        ? request.createdAt
        : signed[signed.length - 1]?.createdAt ?? request.createdAt,
    });
  }
  return entries;
};
