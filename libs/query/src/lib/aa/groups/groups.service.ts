'use client';
import { useEffect } from 'react';
import {
  keepPreviousData,
  useMutation,
  UseMutationOptions,
  UseMutationResult,
  useQuery,
  UseQueryOptions,
  useQueryClient,
} from '@tanstack/react-query';
import { useProjectAction } from '../../projects';
import { useAAProjectSettingsList } from '../settings';
import {
  useStakeholdersGroupsStore,
  useBeneficiariesGroupStore,
} from './groups.store';
import { UUID } from 'crypto';
import { toast } from 'react-toastify';
import { showToast } from 'libs/query/src/utils/custom-toast';
import { useBeneficiaryGroupsStore } from '../../beneficiary/beneficiary-groups.store';
import { BeneficiaryGroupListItem } from '@rahat-ui/types';
import { useTranslations } from 'next-intl';
import { resolveBackendErrorMessage } from '../../../utils/i18n/backend-error';

export type BeneficiaryAllocation = { beneficiaryId: string; amount: number };

export const useAllocationFormula = (projectUUID: UUID) => {
  const { data, isError } = useAAProjectSettingsList(projectUUID);
  const list = data as { name: string; value: any }[] | undefined;
  // AA lowercases setting keys
  const settings: Record<string, unknown> | undefined = list?.find(
    (setting) => setting.name === 'ALLOCATION_FORMULA_SETTINGS',
  )?.value;
  // Translation key (AA_PROJECT) explaining why assigning is blocked
  const errorKey =
    isError && !list ? 'ALLOCATION_SETTINGS_LOAD_FAILED' : undefined;
  // Until settings arrive we can't tell whether the project uses a formula.
  // A missing or unknown type is an equal split, as in AA.
  return {
    isReady: !!list,
    isFamilySize: settings?.['type'] === 'family_size',
    settings,
    errorKey,
  };
};

export const useSuggestAllocation = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      ...payload
    }: {
      projectUUID: UUID;
      beneficiaryGroupId: string;
    }) => {
      const response = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aaProject.beneficiary.suggest_allocation',
          payload,
        },
      });
      const data = response?.data as
        | { allocations?: BeneficiaryAllocation[]; total: number }
        | undefined;
      if (!data?.allocations?.length) {
        throw new Error(t('ALLOCATION_SUGGESTION_MISSING'));
      }
      return { allocations: data.allocations, total: data.total };
    },
    onSuccess: () => {
      q.reset();
    },
    onError: (error: any) => {
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_CALCULATING_ALLOCATION'),
        description: resolveBackendErrorMessage(
          tb,
          error?.response?.data?.code,
          error?.response?.data?.params,
          ['STAKEHOLDERS_GROUPS'],
          error?.response?.data?.message || error?.message || t('ERROR'),
        ),
      });
    },
  });
};

type StakeholderGroupArgs = {
  projectUUID: UUID;
  stakeholdersGroupPayload: {
    name: string;
    stakeholders: Array<{
      uuid: string;
    }>;
  };
};

export const useCreateStakeholdersGroups = <
  TData = unknown,
  TError = unknown,
  TContext = unknown,
>(
  options?: Omit<
    UseMutationOptions<TData, TError, StakeholderGroupArgs, TContext>,
    'mutationFn'
  >,
): UseMutationResult<TData, TError, StakeholderGroupArgs, TContext> => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();

  const mutationResults = useMutation<
    TData,
    TError,
    StakeholderGroupArgs,
    TContext
  >({
    mutationFn: async ({ projectUUID, stakeholdersGroupPayload }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aaProject.stakeholders.addGroup',
          payload: stakeholdersGroupPayload,
        },
      }) as TData;
    },
    onSuccess: async (data, variables, ctx) => {
      q.reset();
      await qc.invalidateQueries({
        queryKey: ['stakeholdersGroups'],
      });
      options?.onSuccess?.(data, variables, ctx);
      toast.success(t('STAKEHOLDERS_GROUP_ADDED_SUCCESSFULLY'));
    },
    onError: (error, variables, ctx) => {
      q.reset();
      options?.onError?.(error, variables, ctx);
      const rawMessage = (error as any)?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        (error as any)?.response?.data?.code,
        (error as any)?.response?.data?.params,
        ['STAKEHOLDERS_GROUPS'],
        rawMessage,
      );
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_ADDING_STAKEHOLDERS_GROUP'),
        description: errorMessage,
      });
    },
    ...options,
  });

  return {
    ...mutationResults,
    mutate: (variables: StakeholderGroupArgs) => {
      if (!mutationResults.isPending) {
        mutationResults.mutate(variables);
      }
    },
  };
};
export const useCreateBenficiariesGroups = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      beneficiariesGroupPayload,
    }: {
      projectUUID: UUID;
      beneficiariesGroupPayload: {
        name: string;
        beneficiaries: Array<{
          uuid: string;
        }>;
      };
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aaProject.beneficiary.addGroup',
          payload: beneficiariesGroupPayload,
        },
      });
    },
    onSuccess: () => {
      q.reset();
      toast.success(t('BENEFICIARIES_GROUP_ADDED_SUCCESSFULLY'));
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['STAKEHOLDERS_GROUPS'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_ADDING_BENEFICIARIES_GROUP'),
        description: errorMessage,
      });
    },
  });
};

export const useReserveTokenForGroups = () => {
  const t = useTranslations('AA_PROJECT');
  const ta = useTranslations('APPROVALS');
  const tb = useTranslations();
  const q = useProjectAction();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      reserveTokenPayload,
    }: {
      projectUUID: UUID;
      reserveTokenPayload: {
        beneficiaryGroupId: string;
        numberOfTokens: number;
        totalTokensReserved: number;
        title: string;
        allocations?: BeneficiaryAllocation[];
        isPayoutIntegrated?: boolean;
        skipOldPayoutForRemaining?: boolean;
        params?: {
          type: string;
          mode: string;
          payoutProcessorId?: string;
          extras?: Record<string, string | undefined>;
        };
      };
    }) => {
      const response = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aaProject.beneficiary.reserve_token_to_group',
          payload: reserveTokenPayload,
        },
      });
      return response?.data;
    },
    onSuccess: (data: any, { projectUUID }) => {
      q.reset();
      if (data?.status === 'error') return;
      if (data?.pendingApproval) {
        qc.invalidateQueries({
          predicate: (query) =>
            query.queryKey[0] === 'aa.approvals.list' &&
            query.queryKey.includes(projectUUID),
        });
        toast.success(ta('FUNDS_RESERVED_FOR_APPROVAL'));
        return;
      }
      toast.success(t('TOKEN_RESERVE_ADDED_SUCCESSFULLY'));
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['STAKEHOLDERS_GROUPS'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_RESERVING_TOKENS'),
        description: errorMessage,
      });
    },
  });
};

export const useValidateTokenAssignment = () => {
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      groupId,
    }: {
      projectUUID: UUID;
      groupId: string;
    }) => {
      const response = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aaProject.beneficiary.validate_token_assignment',
          payload: { groupId },
        },
      });
      return response?.data;
    },
    onSuccess: () => {
      q.reset();
    },
    onError: (error: any) => {
      q.reset();
    },
  });
};

export const useStakeholdersGroups = (uuid: UUID, payload: any) => {
  const q = useProjectAction();
  const { setStakeholdersGroups, setStakeholdersGroupsMeta } =
    useStakeholdersGroupsStore((state) => ({
      setStakeholdersGroups: state.setStakeholdersGroups,
      setStakeholdersGroupsMeta: state.setStakeholdersGroupsMeta,
    }));

  const query = useQuery({
    queryKey: ['stakeholdersGroups', uuid, payload],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.stakeholders.getAllGroups',
          payload: payload,
        },
      });
      return mutate.response;
    },
    staleTime: 20 * 60 * 1000, // 20 minutes
  });

  useEffect(() => {
    if (query?.data) {
      setStakeholdersGroups(query?.data?.data);
      setStakeholdersGroupsMeta(query?.data?.meta);
    }
  }, [query.data]);

  return { ...query, stakeholdersGroupsMeta: query?.data?.meta };
};

// One shared list: a new [] on each render would rerun every effect that
// depends on the groups, which can loop while they load or after they fail.
const NO_GROUPS: BeneficiaryGroupListItem[] = [];

export const useBeneficiaryGroups = (
  uuid: UUID,
  payload: any,
  options?: Omit<UseQueryOptions, 'queryKey' | 'queryFn'>,
) => {
  const q = useProjectAction();
  const { setBeneficiaryGroups } = useBeneficiaryGroupsStore((state) => ({
    setBeneficiaryGroups: state.setBeneficiaryGroups,
  }));

  const query = useQuery<any>({
    queryKey: ['stakeholdersGroups', uuid, payload],
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...options,
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.beneficiary.getAllGroups',
          payload: payload,
        },
      });
      return mutate.response;
    },
  });

  useEffect(() => {
    if (query?.data) {
      setBeneficiaryGroups(query?.data?.data);
    }
  }, [query.data]);

  const groups: BeneficiaryGroupListItem[] = query.data?.data ?? NO_GROUPS;
  const meta = query.data?.meta;

  return { ...query, data: groups, meta };
};

export const useSingleStakeholdersGroup = (
  uuid: UUID,
  stakeholdersGroupId: UUID,
) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['stakeholdersGroup', uuid, stakeholdersGroupId],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.stakeholders.getOneGroup',
          payload: {
            uuid: stakeholdersGroupId,
          },
        },
      });
      return mutate.data;
    },
    enabled: !!stakeholdersGroupId,
  });
  return query;
};

export const useStakeholdersGroupByUuids = (
  uuid: UUID,
  stakeholdersGroupUuids: string[],
  queryValidation: boolean,
) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['stakeholdersGroupDetailsByUuids', uuid, stakeholdersGroupUuids],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.stakeholders.getGroupDetailsByUuids',
          payload: {
            uuids: stakeholdersGroupUuids,
          },
        },
      });
      return mutate.data;
    },
    enabled: queryValidation,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
  return query;
};

export const useSingleBeneficiaryGroup = (
  uuid: UUID,
  beneficiariesGroupID: UUID,
) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['beneficiaryGroup', uuid, beneficiariesGroupID],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.beneficiary.getOneGroup',
          payload: {
            uuid: beneficiariesGroupID,
          },
        },
      });
      return mutate.data;
    },
    enabled: !!beneficiariesGroupID,
  });
  return query;
};

export const useBeneficiariesGroups = (
  uuid: UUID,
  payload: any,
  options?: { staleTime?: number },
) => {
  const q = useProjectAction();
  const { setBeneficiariesGroups, setBeneficiariesGroupsMeta } =
    useBeneficiariesGroupStore((state) => ({
      setBeneficiariesGroups: state.setBeneficiariesGroup,
      setBeneficiariesGroupsMeta: state.setBeneficiariesGroupMeta,
    }));

  const query = useQuery({
    queryKey: ['beneficiaryGroups', uuid, payload],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.beneficiary.getAllGroups',
          payload: payload,
        },
      });
      return mutate.response;
    },
    staleTime: options?.staleTime ?? 20 * 60 * 1000, // default 20 minutes
  });

  useEffect(() => {
    if (query?.data) {
      const benfGroupsFormatted = query?.data?.data?.map((d: any) => {
        return {
          ...d,
          // members: d?.groupedBeneficiaries?.map((m: any) => {
          //   return m?.Beneficiary
          // })
        };
      });

      // setBeneficiariesGroups(query?.data?.data);
      setBeneficiariesGroups(benfGroupsFormatted);
      setBeneficiariesGroupsMeta(query?.data?.meta);
    }
  }, [query.data]);

  return { ...query, stakeholdersGroupsMeta: query?.data?.meta };
};

export const useUpdateStakeholdersGroups = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      stakeholdersGroupPayload,
    }: {
      projectUUID: UUID;
      stakeholdersGroupPayload: {
        uuid: string;
        name?: string;
        stakeholders?: Array<{
          uuid: string;
        }>;
      };
    }) => {
      return q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aaProject.stakeholders.updateGroup',
          payload: stakeholdersGroupPayload,
        },
      });
    },
    onSuccess: async (_, variables) => {
      q.reset();
      await qc.invalidateQueries({
        queryKey: ['stakeholdersGroups'],
      });
      await qc.invalidateQueries({
        queryKey: ['stakeholdersGroup'],
      });
      qc.invalidateQueries({
        queryKey: [
          'stakeholdersGroup',
          variables.projectUUID,
          variables.stakeholdersGroupPayload.uuid,
        ],
      });
      toast.success(t('STAKEHOLDERS_GROUP_UPDATED_SUCCESSFULLY'));
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['STAKEHOLDERS_GROUPS'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_UPDATING_STAKEHOLDERS_GROUP'),
        description: errorMessage,
      });
    },
  });
};

export const useDeleteStakeholdersGroups = () => {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const qc = useQueryClient();
  const q = useProjectAction();
  return useMutation({
    mutationFn: async ({
      projectUUID,
      stakeholdersGroupPayload,
    }: {
      projectUUID: UUID;
      stakeholdersGroupPayload: {
        uuid: string;
      };
    }) => {
      const response = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aaProject.stakeholders.deleteGroup',
          payload: stakeholdersGroupPayload,
        },
      });
      // return the full response so component can check isSuccess and activities
      return response?.data || response;
    },
    onSuccess: (data) => {
      // only show success toast if isSuccess is not false
      if (data?.isSuccess === true) {
        q.reset();
        qc.invalidateQueries({
          queryKey: ['stakeholdersGroups', 'stakeholders'],
        });
        toast.success(t('STAKEHOLDERS_GROUP_REMOVED_SUCCESSFULLY'));
      }
    },
    onError: (error: any) => {
      const rawMessage = error?.response?.data?.message || t('ERROR');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        error?.response?.data?.code,
        error?.response?.data?.params,
        ['STAKEHOLDERS_GROUPS'],
        rawMessage,
      );
      q.reset();
      showToast({
        type: 'error',
        title: t('ERROR_WHILE_REMOVING_STAKEHOLDERS_GROUP'),
        description: errorMessage,
      });
    },
  });
};

export const useGroupsReservedFunds = (uuid: UUID, payload: any) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['groupsreservedfunds', uuid, payload],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.beneficiary.get_all_token_reservation',
          payload: payload,
        },
      });
      return mutate;
    },
  });

  return query;
};

export const useSingleGroupReservedFunds = (
  uuid: UUID,
  fundId: string | string[],
) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['fundmanagement', uuid, fundId],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.beneficiary.get_one_token_reservation',
          payload: {
            uuid: fundId,
          },
        },
      });

      return mutate.data;
    },
  });
  return query;
};

export const useReservationStats = (uuid: UUID) => {
  const q = useProjectAction();

  const query = useQuery({
    queryKey: ['reservationstats', uuid],
    queryFn: async () => {
      const mutate = await q.mutateAsync({
        uuid,
        data: {
          action: 'aaProject.beneficiary.get_reservation_stats',
          payload: {},
        },
      });
      return mutate;
    },
  });
  return query;
};
