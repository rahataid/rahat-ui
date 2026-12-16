import { UUID } from 'crypto';
import { useUserStore } from '@rumsan/react-query';
import {
  ApprovalLayerRef,
  ApprovalRequest,
  useApproval,
  useApprovalFlowSettings,
} from '@rahat-ui/query';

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
  const baseLayers: ApprovalLayerRef[] =
    detail.data?.layers ??
    flow.settings.layers.map((layer, index) => ({
      level: index + 1,
      label: layer.label,
    }));
  const layers: ApprovalLayerRef[] = baseLayers.map((layer) => ({
    ...layer,
    role: layer.role || flow.settings.layers[layer.level - 1]?.role,
  }));
  const decisions = detail.data?.decisions ?? [];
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
  };
}
