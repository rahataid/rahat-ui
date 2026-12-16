import { UUID } from 'crypto';
import { useUserStore } from '@rumsan/react-query';
import {
  ApprovalLayerRef,
  ApprovalRequest,
  useApproval,
  useApprovalFlowSettings,
} from '@rahat-ui/query';
import { useProjectAbility } from 'apps/rahat-ui/src/providers/project-ability-provider';
import { approvalAction } from 'apps/rahat-ui/src/constants/ability.constants';

export function useApprovalSigning(
  projectUUID: UUID,
  latest: ApprovalRequest | undefined,
  subject: string,
) {
  const { ability } = useProjectAbility();
  const user = useUserStore((state) => state.user);
  const flow = useApprovalFlowSettings(projectUUID);
  const detail = useApproval(
    projectUUID,
    latest ? { uuid: latest.uuid } : null,
  );

  const request = detail.data ?? latest;
  const layers: ApprovalLayerRef[] =
    detail.data?.layers ??
    flow.settings.layers.map((layer, index) => ({
      level: index + 1,
      label: layer.label,
    }));
  const decisions = detail.data?.decisions ?? [];
  const waitingLevel = (request?.approvedLevels ?? 0) + 1;
  const waitingLayer = layers.find((layer) => layer.level === waitingLevel);
  const userId: number | undefined = user?.data?.id;
  const isRequester =
    userId !== undefined && request?.requestedById === userId;
  const alreadySigned =
    userId !== undefined && decisions.some((d) => d.decidedById === userId);
  const permitted = ability.can(approvalAction(waitingLevel), subject);
  const isOpen = request?.status === 'PENDING' && !!waitingLayer;
  const canSign = isOpen && permitted && !isRequester && !alreadySigned;

  return {
    request,
    flow,
    isLoading: flow.isLoading || (!!latest && detail.isLoading),
    layers,
    decisions,
    waitingLayer,
    permitted,
    isRequester,
    alreadySigned,
    isOpen,
    canSign,
  };
}
