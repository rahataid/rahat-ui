import { UUID } from 'crypto';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { toast } from 'react-toastify';
import { showToast } from 'libs/query/src/utils/custom-toast';
import { TAGS } from 'libs/query/src/config';
import { useProjectAction } from '../../projects';
import { useRSQuery } from '@rumsan/react-query';
import { useTranslations } from 'next-intl';
import { resolveBackendErrorMessage } from '../../../utils/i18n/backend-error';

export enum PayoutType {
  FSP = 'FSP',
  VENDOR = 'VENDOR',
  CVA = 'CVA',
}

export enum PayoutMode {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
}

interface Payout {
  page?: number;
  perPage?: number;
  type?: PayoutType;
  mode?: PayoutMode;
  payoutType?: string;
  groupName?: string;
  payoutProcessorId?: string;
  startDate?: string;
  endDate?: string;
}

interface CreatePayout {
  type: PayoutType;
  mode: PayoutMode;
  status?: string;
  extras?: any;
  groupId: string;
  payoutProcessorId?: string;
}

export const useCreatePayout = () => {
  const t = useTranslations('AA_PROJECT');
  const ta = useTranslations('APPROVALS');
  const tb = useTranslations();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      payload,
    }: {
      projectUUID: UUID;
      payload: CreatePayout;
      needsApproval?: boolean;
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.create',
          payload: payload,
        },
      });
    },
    onSuccess: (_data, { needsApproval }) => {
      q.reset();
      toast.success(
        needsApproval
          ? ta('PAYOUT_CREATED_FOR_APPROVAL')
          : t('PAYOUT_CREATED_SUCCESSFULLY'),
      );
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['FUND_MANAGEMENT_PAYOUT'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_CREATING_PAYOUT'),
        description: errorMessage,
      });
    },
  });
};

export const usePayouts = (projectUUID: UUID, payload: Payout) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: [
      'payouts',
      projectUUID,
      payload.startDate,
      payload.endDate,
      payload,
    ],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.list',
          payload: payload,
        },
      });
      return mutate;
    },
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data?.data?.length) return false;
      const hasActive = data.data.some(
        (p: any) =>
          p.status !== 'COMPLETED' &&
          p.status !== 'FAILED' &&
          p.status !== 'NOT_STARTED',
      );
      return hasActive ? 5000 : false;
    },
    staleTime: 5 * 60 * 60 * 1000, // 5 hrs
  });
  return query;
};

export const usePayoutStats = (
  projectUUID: UUID,
  params?: { startDate?: string; endDate?: string; _v?: number },
) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['payout-stats', projectUUID, params],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.jobs.payout.getPayoutStats',
          payload: {
            ...(params?.startDate && { startDate: params.startDate }),
            ...(params?.endDate && { endDate: params.endDate }),
          },
        },
      });
      return mutate.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
  return query;
};
export const useSinglePayout = (projectUUID: UUID, payload: { uuid: UUID }) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['payout', projectUUID, payload],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.get',
          payload: payload,
        },
      });
      return mutate.data;
    },
    staleTime: 60 * 60 * 1000, // 1 hr
  });
  return query;
};

export const useGetPayoutLogs = (projectUUID: UUID, payload: any) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['payout', projectUUID, payload],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.getPayoutLogs',
          payload: payload,
        },
      });
      return mutate;
    },
    staleTime: 60 * 60 * 1000, // 1 hr
  });
  return query;
};

export const useGetPayoutLog = (projectUUID: UUID, payload: any) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['payout', projectUUID, payload],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.getPayoutLog',
          payload: payload,
        },
      });
      return mutate;
    },
    staleTime: 60 * 60 * 1000, // 1 hr
  });
  return query;
};

export const useUpdatePayout = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      payload,
    }: {
      projectUUID: UUID;
      payload: CreatePayout;
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.update',
          payload: payload,
        },
      });
    },
    onSuccess: () => {
      q.reset();
      qc.invalidateQueries({ queryKey: ['payouts'] });
      qc.invalidateQueries({ queryKey: ['payout'] });
      qc.invalidateQueries({ queryKey: ['payout-stats'] });
      toast.success(t('PAYOUT_UPDATED_SUCCESSFULLY'));
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['FUND_MANAGEMENT_PAYOUT'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_UPDATING_PAYOUT'),
        description: errorMessage,
      });
    },
  });
};

export const useTriggerForPayoutFailed = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      payload,
    }: {
      projectUUID: UUID;
      payload: {
        payoutUUID: string;
        otp: string;
      };
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.triggerFailedPayoutRequest',
          payload: payload,
        },
      });
    },
    onSuccess: () => {
      q.reset();
      qc.invalidateQueries({ queryKey: ['payouts'] });
      qc.invalidateQueries({ queryKey: ['payout'] });
      qc.invalidateQueries({ queryKey: ['payout-stats'] });
      toast.success(t('PAYOUT_TRIGGERD_SUCCESSFULLY'));
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['FUND_MANAGEMENT_PAYOUT'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_TRIGGERING_PAYOUT'),
        description: errorMessage,
      });
    },
  });
};

export const useTriggerForOnePayoutFailed = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      payload,
    }: {
      projectUUID: UUID;
      payload: {
        beneficiaryRedeemUuid: string;
        otp: string;
      };
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.triggerOneFailedPayoutRequest',
          payload: payload,
        },
      });
    },
    onSuccess: () => {
      q.reset();
      qc.invalidateQueries({ queryKey: ['payouts'] });
      qc.invalidateQueries({ queryKey: ['payout'] });
      qc.invalidateQueries({ queryKey: ['payout-stats'] });
      toast.success(t('PAYOUT_UPDATED_SUCCESSFULLY'));
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['FUND_MANAGEMENT_PAYOUT'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_UPDATING_PAYOUT'),
        description: errorMessage,
      });
    },
  });
};

export const useSendPayoutOtp = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      payload,
    }: {
      projectUUID: UUID;
      payload: {
        email: string;
      };
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.sendOtp',
          payload: payload,
        },
      });
    },
    onSuccess: (_data, { payload }) => {
      q.reset();
      qc.invalidateQueries({ queryKey: ['payouts'] });
      qc.invalidateQueries({ queryKey: ['payout'] });
      toast.success(
        t('RAHAT_PIN_SENT_SUCCESSFULLY_TO', { email: payload.email }),
      );
    },
    onError: (error: any) => {
      const rawMessage =
        error?.response?.data?.message || tb('GLOBAL.ERROR' as never);
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['FUND_MANAGEMENT_PAYOUT', 'GROUP_CASH_TRANSFER'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_SENDING_OTP'),
        description: errorMessage,
      });
    },
  });
};

export const useTriggerPayout = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      payload,
    }: {
      projectUUID: UUID;
      payload: {
        uuid: string;
        otp: string;
      };
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.triggerPayout',
          payload: payload,
        },
      });
    },
    onSuccess: () => {
      q.reset();
      qc.invalidateQueries({ queryKey: ['payouts'] });
      qc.invalidateQueries({ queryKey: ['payout'] });
      toast.success(t('PAYOUT_UPDATED_SUCCESSFULLY'));
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['FUND_MANAGEMENT_PAYOUT', 'GROUP_CASH_TRANSFER'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_UPDATING_PAYOUT'),
        description: errorMessage,
      });
    },
  });
};

export const usePaymentProviders = ({ projectUUID }: { projectUUID: UUID }) => {
  const q = useProjectAction();

  return useQuery({
    queryKey: ['aa.payout.getPaymentProviders', projectUUID],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.getPaymentProviders',
          payload: {},
        },
      });
      return mutate.data;
    },
    enabled: !!projectUUID,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const usePayoutExportLogs = ({
  projectUUID,
  payoutUUID,
}: {
  projectUUID: UUID;
  payoutUUID: string;
}) => {
  const q = useProjectAction();

  return useQuery({
    queryKey: ['aa.jobs.payout.exportPayoutLogs', payoutUUID],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.jobs.payout.exportPayoutLogs',
          payload: {
            payoutUUID,
          },
        },
      });
      return mutate.data;
    },
    enabled: !!projectUUID,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const usePayoutExportPdfFile = () => {
  const q = useProjectAction();

  return useMutation({
    mutationFn: async ({
      projectUUID,
      payoutUUID,
      transactionType,
      transactionStatus,
      search,
      sort,
      order,
    }: {
      projectUUID: UUID;
      payoutUUID: string;
      transactionType?: string;
      transactionStatus?: string;
      search?: string;
      sort?: string;
      order?: 'asc' | 'desc';
    }) => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          // Server-side PDF generation: the API renders the payout logs
          // PDF (with photo evidence) and returns it as base64.
          action: 'aa.jobs.payout.exportPayoutLogsPdfFile',
          payload: {
            payoutUUID,
            ...(transactionType ? { transactionType } : {}),
            ...(transactionStatus ? { transactionStatus } : {}),
            ...(search ? { search } : {}),
            ...(sort ? { sort } : {}),
            ...(order ? { order } : {}),
          },
        },
      });
      return mutate.data as {
        filename: string;
        mimeType: string;
        base64: string;
      };
    },
  });
};

export const useVerifyManualPayout = () => {
  const t = useTranslations('AA_PROJECT');
  const tRoot = useTranslations();
  const tb = useTranslations();
  const queryClient = useQueryClient();
  const { rumsanService } = useRSQuery();

  return useMutation({
    mutationFn: async ({
      selectedFile,
      doctype,
      projectId,
      payload,
    }: {
      selectedFile: File;
      doctype: string;
      projectId?: UUID;
      payload?: {
        payoutUUID: string;
        matchBy?: 'bankAccount' | 'phoneNumber';
      };
    }) => {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('doctype', doctype);
      formData.append('action', 'aa.payout.verifyManualPayout');
      if (payload) {
        formData.append('payload', JSON.stringify(payload));
      }

      const response = await rumsanService.client.post(
        `/projects/${projectId}/upload`,
        formData,
      );
      return response?.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [TAGS.VERFIY_MANUAL_PAYOUT] });
      toast.success(t('MANUAL_PAYOUT_VERIFIED'));
    },
    onError: (error: any) => {
      console.error('Upload error', error);
      const rawMessage: string =
        error?.response?.data?.message || error?.message || '';
      const message = resolveBackendErrorMessage(
        tRoot,
        error?.response?.data?.code,
        error?.response?.data?.params,
        [
          'PROJECT_INFO_DASHBOARD_USAGE_AUDIT_CHART_REPORTS',
          'BENEFICIARY_IMPORT_COMMUNITY_BENEFICIARY',
        ],
        rawMessage,
      );

      showToast({
        type: 'error',
        title: t('VERIFICATION_FAILED'),
        description: message,
      });
    },
  });
};
export const useCompletePayout = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      payload,
    }: {
      projectUUID: UUID;
      payload: {
        uuid: string;
      };
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.payout.complete',
          payload: payload,
        },
      });
    },
    onSuccess: () => {
      q.reset();
      qc.invalidateQueries({ queryKey: ['payouts'] });
      qc.invalidateQueries({ queryKey: ['payout'] });
      toast.success(t('PAYOUT_IS_MARKED_COMPLETED'));
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['FUND_MANAGEMENT_PAYOUT', 'GROUP_CASH_TRANSFER'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_UPDATING_PAYOUT'),
        description: errorMessage,
      });
    },
  });
};
