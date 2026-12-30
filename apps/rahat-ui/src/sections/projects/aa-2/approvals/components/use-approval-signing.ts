import { UUID } from 'crypto';
import { useUserStore } from '@rumsan/react-query';
import {
  ApprovalRequest,
  useApproval,
  useApprovalFlowSettings,
} from '@rahat-ui/query';
import type { DisplayLayer } from './approval-history';

export function useApprovalSigning(
  projectUUID: UUID,
  latest: ApprovalRequest | undefined,
) {
  const user = useUserStore((state) => state.user);
  const flow = useApprovalFlowSettings(projectUUID);
  const detail = useApproval(
    projectUUID,
    latest ? { uuid: latest.uuid } : null,
  );

  const request = detail.data ?? latest;
  const decisions = detail.data?.decisions ?? [];
  const liveLayers: DisplayLayer[] =
    detail.data?.layers ??
    flow.settings.layers.map((layer, index) => ({
      level: index + 1,
      label: layer.label,
    }));
  // The backend always returns today's settings as `layers`, but a rejected or
  // already-run request is frozen: its flow is whatever was signed (decisions
  // keep their level and label). Later settings edits must not change it.
  const isFrozen =
    request?.status === 'REJECTED' ||
    (request?.status === 'APPROVED' && !!request.executedAt);
  const signedLayers: DisplayLayer[] = decisions
    .map(({ level, label }) => ({ level, label }))
    .sort((a, b) => a.level - b.level);
  // Open requests follow the live settings (so a newly added layer shows up),
  // but never drop a layer that already has a decision.
  const baseLayers: DisplayLayer[] =
    isFrozen && signedLayers.length
      ? signedLayers
      : [
          ...liveLayers,
          ...signedLayers
            .filter((s) => !liveLayers.some((l) => l.level === s.level))
            .map((s) => ({ ...s, removed: true })),
        ].sort((a, b) => a.level - b.level);
  const layers: DisplayLayer[] = baseLayers.map((layer) => ({
    ...layer,
    role:
      layer.role ||
      (isFrozen ? undefined : flow.settings.layers[layer.level - 1]?.role),
  }));
  const waitingLevel = (request?.approvedLevels ?? 0) + 1;
  const waitingLayer = layers.find((layer) => layer.level === waitingLevel);
  const userId: number | undefined = user?.data?.id;
  const isRequester =
    userId !== undefined && request?.requestedById === userId;
  const alreadySigned =
    userId !== undefined && decisions.some((d) => d.decidedById === userId);
  const isOpen = request?.status === 'PENDING' && !!waitingLayer;
  const isLayerApprover = isOpen && !!detail.data?.viewer?.isLayerApprover;
  const canSign = isOpen && !!detail.data?.viewer?.canSign;
  // Covers every reason (no permission or role, requester, already signed),
  // but not a request whose detail failed to load.
  const cannotSign = isOpen && !!detail.data && !canSign;

  return {
    request,
    flow,
    isLoading: flow.isLoading || (!!latest && detail.isLoading),
    layers,
    decisions,
    waitingLayer,
    isLayerApprover,
    isRequester,
    alreadySigned,
    isOpen,
    canSign,
    cannotSign,
  };
}
