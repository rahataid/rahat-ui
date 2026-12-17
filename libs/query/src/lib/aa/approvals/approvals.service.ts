'use client';
import { useMemo } from 'react';
import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { UUID } from 'crypto';
import { useTranslations } from 'next-intl';
import { toast } from 'react-toastify';
import { showToast } from 'libs/query/src/utils/custom-toast';
import { useProjectAction } from '../../projects';
import { useAAProjectSettingsList } from '../settings';
import { resolveBackendErrorMessage } from '../../../utils/i18n/backend-error';
import {
  APPROVAL_ERROR_GROUPS,
  APPROVAL_FLOW_SETTINGS,
  APPROVALS_QUERY_KEYS,
} from './approvals.constants';
import { parseApprovalFlowSettings } from './approvals.settings';
import {
  ApprovalEntityType,
  ApprovalListFilters,
  ApprovalRef,
  ApprovalRequest,
} from './types';

const NO_APPROVAL_CODES = ['APPROVAL_ERR_NOT_FOUND', 'APPROVAL_ERR_NOT_AUTHORIZED'];
const STALE_DECISION_CODES = ['APPROVAL_ERR_LAYER_TAKEN', 'APPROVAL_ERR_NOT_PENDING'];

const refreshAfterDecision = (queryClient: QueryClient, projectUUID: UUID) => {
  const keys = [
    APPROVALS_QUERY_KEYS.LIST,
    APPROVALS_QUERY_KEYS.GET,
    'groupsreservedfunds',
    'fundmanagement',
    'payouts',
    'payout',
  ];
  queryClient.invalidateQueries({
    predicate: (query) =>
      keys.includes(query.queryKey[0] as string) &&
      query.queryKey.includes(projectUUID),
  });
};

export const useApprovalFlowSettings = (projectUUID: UUID) => {
  const { data, isLoading } = useAAProjectSettingsList(projectUUID);

  return useMemo(() => {
    const list = data as { name: string; value: unknown }[] | undefined;
    const raw = list?.find(
      (setting) => setting.name === APPROVAL_FLOW_SETTINGS,
    )?.value;
    // Disburse-on-create sends funds without a person, so AA opens no request for it.
    const disbursesOnCreate =
      list?.find((setting) => setting.name === 'DISBURSED_ON_CREATE')
        ?.value === true;
    const settings = parseApprovalFlowSettings(raw);
    const isEnabledFor = (type: ApprovalEntityType) =>
      settings.enabledFor[type] === true;
    const layerCount = (type: ApprovalEntityType) =>
      isEnabledFor(type) ? settings.layers.length : 0;
    return { settings, isLoading, isEnabledFor, layerCount, disbursesOnCreate };
  }, [data, isLoading]);
};

export const useApprovalList = (
  projectUUID: UUID,
  filters: ApprovalListFilters,
  options: { enabled?: boolean } = {},
) => {
  const q = useProjectAction();

  return useQuery({
    queryKey: [APPROVALS_QUERY_KEYS.LIST, projectUUID, filters],
    enabled: !!projectUUID && (options.enabled ?? true),
    retry: false,
    queryFn: async () => {
      try {
        const res = await q.mutateAsync({
          uuid: projectUUID,
          data: { action: 'aa.approvals.list', payload: filters },
        });
        return {
          data: (res.data ?? []) as ApprovalRequest[],
          meta: (res.response as { meta?: Record<string, number> } | undefined)
            ?.meta,
        };
      } catch (error: any) {
        if (NO_APPROVAL_CODES.includes(error?.response?.data?.code)) {
          return { data: [] as ApprovalRequest[], meta: undefined };
        }
        throw error;
      }
    },
  });
};

export const useLatestApprovals = (
  projectUUID: UUID,
  entityType: ApprovalEntityType,
  entityUuids: (string | undefined)[],
) => {
  const key = [...new Set(entityUuids.filter(Boolean) as string[])]
    .sort()
    .join(',');
  const ids = useMemo(() => (key ? key.split(',') : []), [key]);
  const query = useApprovalList(
    projectUUID,
    { entityType, entityUuids: ids, perPage: 100 },
    { enabled: ids.length > 0 },
  );
  const byEntity = useMemo(() => {
    const latest = new Map<string, ApprovalRequest>();
    for (const request of query.data?.data ?? []) {
      if (!latest.has(request.entityUuid)) {
        latest.set(request.entityUuid, request);
      }
    }
    return latest;
  }, [query.data]);
  return { ...query, byEntity };
};

export const useApproval = (projectUUID: UUID, ref: ApprovalRef | null) => {
  const q = useProjectAction();

  return useQuery({
    queryKey: [APPROVALS_QUERY_KEYS.GET, projectUUID, ref],
    enabled: !!projectUUID && !!ref,
    retry: false,
    queryFn: async () => {
      try {
        const res = await q.mutateAsync({
          uuid: projectUUID,
          data: { action: 'aa.approvals.get', payload: ref },
        });
        return (res.data ?? null) as ApprovalRequest | null;
      } catch (error: any) {
        if (NO_APPROVAL_CODES.includes(error?.response?.data?.code)) {
          return null;
        }
        throw error;
      }
    },
  });
};

const useDecision = (
  projectUUID: UUID,
  action: 'aa.approvals.approve' | 'aa.approvals.reject',
) => {
  const t = useTranslations('APPROVALS');
  const tb = useTranslations();
  const q = useProjectAction();
  const queryClient = useQueryClient();
  const approving = action === 'aa.approvals.approve';

  return useMutation({
    mutationFn: async (payload: {
      uuid: string;
      note?: string;
      reason?: string;
    }) =>
      q.mutateAsync({
        uuid: projectUUID,
        data: { action, payload },
      }),
    onSuccess: () => {
      q.reset();
      toast.success(t(approving ? 'APPROVED_TOAST' : 'REJECTED_TOAST'));
      refreshAfterDecision(queryClient, projectUUID);
    },
    onError: (error: any) => {
      const code = error?.response?.data?.code;
      const errorMessage = resolveBackendErrorMessage(
        tb,
        code,
        error?.response?.data?.params,
        APPROVAL_ERROR_GROUPS,
        error?.response?.data?.message || t('SOMETHING_WENT_WRONG'),
      );
      q.reset();
      showToast({
        type: 'error',
        title: t(approving ? 'APPROVE_FAILED' : 'REJECT_FAILED'),
        description: errorMessage,
      });
      if (STALE_DECISION_CODES.includes(code)) {
        refreshAfterDecision(queryClient, projectUUID);
      }
    },
  });
};

export const useApproveRequest = (projectUUID: UUID) =>
  useDecision(projectUUID, 'aa.approvals.approve');

export const useRejectRequest = (projectUUID: UUID) =>
  useDecision(projectUUID, 'aa.approvals.reject');
