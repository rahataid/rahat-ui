import { useMemo, useState } from 'react';
import { Button } from 'libs/shadcn/src/components/ui/button';
import { Loader2, UserRound } from 'lucide-react';
import { DemoTable, NoResult } from 'apps/rahat-ui/src/common';
import { useTranslations } from 'next-intl';
import {
  useAllocationFormula,
  useApprovalFlowSettings,
  useFundAssignmentStore,
  useGetBeneficiaryGroup,
  useReserveTokenForGroups,
  useSuggestAllocation,
} from '@rahat-ui/query';
import { useRouter } from 'next/navigation';
import { truncatedText } from 'apps/community-tool-ui/src/utils';
import { useBoolean } from 'apps/rahat-ui/src/hooks/use-boolean';
import dynamic from 'next/dynamic';
import { FundWithPayoutSchema } from 'apps/rahat-ui/src/sections/projects/aa-2/payout/initiatePayout/schemas/payout.validation';
import { handleBuildPayoutPayload } from 'apps/rahat-ui/src/sections/projects/aa-2/fundManagement/utils/utils';

import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { getFamilySize } from '../../beneficiary/pii/pii.config';
import { useBeneficiaryPiiColumns } from '../../beneficiary/pii/use.pii.columns';
import useBeneficiariesGroupTableColumn from '../../payout/initiatePayout/useBeneficiariesGroupTablecolumn';

import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';

const ErrorInfoPopupModel = dynamic(() => import('./errorInfoPopupModel'));
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';
import AllocationFormulaCard from './allocation.formula.card';

export default function Confirmation({
  payoutData,
  onPayoutData,
  onComplete,
}: {
  payoutData: FundWithPayoutSchema | null;
  onPayoutData: (data: FundWithPayoutSchema | null) => void;
  onComplete?: () => void;
}) {
  const t = useTranslations('AA_PROJECT');
  const ta = useTranslations('APPROVALS');
  const tg = useTranslations('GLOBAL');
  // State goes here
  const errorModule = useBoolean();
  const [errorData, setErrorData] = useState(null);

  // Router goes here
  const router = useRouter();

  // Store goes here
  const { assignedFundData, setAssignedFundData } = useFundAssignmentStore(
    (state) => ({
      assignedFundData: state.assignedFundData,
      setAssignedFundData: state.setAssignedFundData,
    }),
  );

  const { projectUUID, reserveTokenPayload } = assignedFundData;

  // Query goes here
  const {
    data: group,
    isFetching: isGroupFetching,
    refetch: refetchGroup,
  } = useGetBeneficiaryGroup(
    reserveTokenPayload.beneficiaryGroupId,
  );

  const reserveTokenForGroups = useReserveTokenForGroups();
  const approvalFlow = useApprovalFlowSettings(projectUUID);
  const approvalLayers = approvalFlow.disbursesOnCreate
    ? 0
    : approvalFlow.layerCount('DISBURSEMENT');
  const formatNum = useNumberFormat();
  const suggestAllocation = useSuggestAllocation();
  const {
    isReady: isFormulaReady,
    isFamilySize,
    errorKey: formulaErrorKey,
  } = useAllocationFormula(projectUUID);
  const amountByBeneficiary = useMemo(
    () =>
      new Map<string, number>(
        reserveTokenPayload.allocations?.map(
          (a: { beneficiaryId: string; amount: number }) => [
            a.beneficiaryId,
            a.amount,
          ],
        ),
      ),
    [reserveTokenPayload.allocations],
  );
  // Never fall back to an equal share on a formula project
  const amountFor = (beneficiaryId: string) =>
    isFamilySize
      ? amountByBeneficiary.get(beneficiaryId)
      : reserveTokenPayload.tokenAmountPerBenef;
  const isSuggestionMissing =
    isFamilySize &&
    (!reserveTokenPayload.allocations ||
      (!!group &&
        (reserveTokenPayload.allocations.length !==
          group.data.groupedBeneficiaries.length ||
          group.data.groupedBeneficiaries.some(
            (i: any) => !amountByBeneficiary.has(i.Beneficiary.uuid),
          ))));
  // Amounts can't be checked against members until the group is up to date
  const isAwaitingGroup = isFamilySize && (!group || isGroupFetching);

  // The formula counts these as a base family, so the user should know
  const withoutFamilySize = isFamilySize
    ? group?.data?.groupedBeneficiaries.filter(
        (i: any) => getFamilySize(i.Beneficiary) === undefined,
      ).length ?? 0
    : 0;

  // Handlers goes here
  const cardData = useMemo(
    () => [
      { label: t('TITLE'), value: reserveTokenPayload.title, isText: true },
      {
        label: t('BENEFICIARY_GROUP_NAME'),
        value: reserveTokenPayload.beneficiaryName,
        isText: true,
      },
      {
        label: t('TOTAL_BENEFICIARIES2'),
        value: group?.data?.groupedBeneficiaries.length,
      },
      ...(isFamilySize
        ? []
        : [
            {
              label: t('TOKEN_ASSIGNED_PER_BENEFICIARY'),
              value: reserveTokenPayload.tokenAmountPerBenef,
            },
          ]),
      {
        label: t('TOTAL_TOKEN_AMOUNT_LABEL'),
        value: reserveTokenPayload.numberOfTokens,
      },
    ],
    [group, reserveTokenPayload, isFamilySize],
  );

  const benefData = useMemo(
    () =>
      group?.data?.groupedBeneficiaries.map((i: any) => ({
        label: truncatedText(i.Beneficiary.walletAddress, 10),
        value: amountFor(i.Beneficiary.uuid),
      })),
    [group, reserveTokenPayload.tokenAmountPerBenef, amountByBeneficiary, isFamilySize],
  );

  const piiColumns = useBeneficiaryPiiColumns((row) => row.beneficiary, {
    withFamilySize: true,
  });
  const walletColumns = useBeneficiariesGroupTableColumn({
    truncateWallet: true,
  });
  const tableData = useMemo(
    () =>
      group?.data?.groupedBeneficiaries.map((i: any) => ({
        beneficiary: i.Beneficiary,
        walletAddress: i.Beneficiary.walletAddress,
        assignedTokens: amountFor(i.Beneficiary.uuid),
      })) ?? [],
    [group, reserveTokenPayload.tokenAmountPerBenef, amountByBeneficiary, isFamilySize],
  );
  const table = useReactTable({
    data: tableData,
    columns: [...piiColumns, ...walletColumns],
    getCoreRowModel: getCoreRowModel(),
  });

  // Shows the new amounts; the user has to confirm again
  const refreshAllocations = async () => {
    let suggestion;
    try {
      await refetchGroup();
      suggestion = await suggestAllocation.mutateAsync({
        projectUUID,
        beneficiaryGroupId: reserveTokenPayload.beneficiaryGroupId,
      });
    } catch (e) {
      console.error('Refreshing allocations::', e);
    }
    setAssignedFundData({
      ...assignedFundData,
      reserveTokenPayload: {
        ...reserveTokenPayload,
        allocations: suggestion?.allocations,
        numberOfTokens: suggestion?.total ?? reserveTokenPayload.numberOfTokens,
      },
    });
  };

  const handleSubmit = async () => {
    // Created a helper to build the payload on submit
    const payoutPayload = handleBuildPayoutPayload(payoutData);
    const payload = {
      ...reserveTokenPayload,
      totalTokensReserved: reserveTokenPayload.numberOfTokens,
      isPayoutIntegrated: !!payoutData?.method && !!payoutData?.mode,
      ...(payoutPayload && { params: payoutPayload }),
    };

    try {
      const data = await reserveTokenForGroups.mutateAsync({
        projectUUID,
        reserveTokenPayload: payload,
      });

      if (data?.isAssignable === false) {
        errorModule.onTrue();
        setErrorData(data);
        return;
      }

      // Clear payout state and navigate, store is cleared when AssignFundsView unmounts
      onPayoutData(null);
      if (onComplete) {
        onComplete();
        return;
      }
      router.push(
        `/projects/aa/${projectUUID}/fund-management?tab=fundManagementList`,
      );
    } catch (e) {
      console.error('Creating reserve token::', e);
      if ((e as any)?.response?.data?.code === 'ALLOCATIONS_OUTDATED') {
        await refreshAllocations();
      }
    }
  };

  return (
    <div className="p-2 pb-24">
      {reserveTokenForGroups.isPending && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-background/80">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-medium">{t('PLEASE_WAIT_PROCESSING')}</p>
        </div>
      )}
      <ErrorInfoPopupModel validateModal={errorModule} errorData={errorData} />
      {reserveTokenPayload.skipOldPayoutForRemaining && (
        <div className="mb-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {t('PREVIOUS_PAYOUT_WILL_BE_CANCELLED', {
            count: assignedFundData?.cancelWallets?.length ?? 0,
          })}
        </div>
      )}
      {approvalLayers > 0 && (
        <div className="mb-3 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
          {ta('DISBURSEMENT_NEEDS_APPROVAL', { count: approvalLayers })}
        </div>
      )}
      {isSuggestionMissing && (
        <div className="mb-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {t('ALLOCATION_SUGGESTION_MISSING')}
        </div>
      )}
      {formulaErrorKey && (
        <div className="mb-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {t(formulaErrorKey)}
        </div>
      )}
      {withoutFamilySize > 0 && (
        <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
          {t('FAMILY_SIZE_MISSING', { count: withoutFamilySize })}
        </div>
      )}
      <AllocationFormulaCard projectUUID={projectUUID} className="mb-3" />
      <div className="flex flex-col lg:flex-row gap-3 mb-3">
        <div
          className={`w-full p-3 rounded-md bg-gray-50 ${
            piiColumns.length ? 'lg:w-2/5' : 'lg:w-[60%]'
          }`}
        >
          <p className="font-semibold text-sm mb-2">{t('FUND_ASSIGNMENT')}</p>
          <div className="flex flex-col space-y-2">
            {cardData.map((i) => (
              <div key={i.label}>
                <p className="text-sm text-muted-foreground">{i.label}</p>
                {i.isText ? (
                  <TruncatedCell
                    text={String(i.value ?? '')}
                    maxLength={30}
                    className="text-lg font-semibold text-primary"
                  />
                ) : (
                  <p className="text-lg font-semibold text-primary">
                    {formatNum(i.value)}
                  </p>
                )}
              </div>
            ))}
          </div>
          {payoutData && payoutData.method && (
            <div className="mt-3 pt-3 border-t">
              <p className="font-semibold text-sm mb-2">{t('PAYOUT_DETAILS')}</p>
              <div className="flex flex-col space-y-2">
                <div>
                  <p className="text-sm text-muted-foreground">{t('METHOD')}</p>
                  <p className="text-base font-semibold text-primary">
                    {translateValue(tg, payoutData.method)}
                  </p>
                </div>
                {payoutData.method != 'FSP' && (
                  <div>
                    <p className="text-sm text-muted-foreground">{t('MODE')}</p>
                    <p className="text-base font-semibold text-primary">
                      {translateValue(tg, payoutData.mode)}
                    </p>
                  </div>
                )}
                {payoutData.vendor?.name && (
                  <div>
                    <p className="text-sm text-muted-foreground">{t('VENDOR_LABEL')}</p>
                    <p className="text-base font-semibold text-primary">
                      {payoutData.vendor.name}
                    </p>
                  </div>
                )}
                {payoutData.paymentProvider?.name && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {t('PAYMENT_PROVIDER')}
                    </p>
                    <p className="text-base font-semibold text-primary">
                      {payoutData.paymentProvider.name}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div
          className={`w-full min-w-0 p-3 rounded-md bg-gray-50 ${
            piiColumns.length ? 'lg:w-3/5' : 'lg:w-[40%]'
          }`}
        >
          <p className="font-semibold text-sm mb-2">
            {t('BENEFICIARIES_LIST')}
            {benefData?.length ? (
              <span className="text-muted-foreground font-normal ml-1">
                ({formatNum(benefData.length)})
              </span>
            ) : null}
          </p>
          <div className="flex flex-col divide-y">
            {piiColumns.length > 0 ? (
              <DemoTable
                table={table}
                tableHeight="max-h-[400px]"
                fixedLayout={false}
                tableClassName="[&_td]:whitespace-nowrap"
              />
            ) : benefData?.length > 0 ? (
              benefData?.map((i: any) => (
                <div
                  key={i.label}
                  className="flex justify-between items-center py-1.5"
                >
                  <div className="font-medium text-sm flex space-x-2 items-center">
                    <UserRound className="h-4 w-4" />
                    <p>{i.label}</p>
                  </div>
                  <p className="text-sm font-semibold text-primary">
                    + {formatNum(i.value)}
                  </p>
                </div>
              ))
            ) : (
              <NoResult message={t('NO_BENEFICIARY_FOUND')} />
            )}
          </div>
        </div>
      </div>

      <div className="fixed bottom-6 right-6 z-50 flex space-x-2 rounded-lg p-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          {t('CANCEL')}
        </Button>
        <Button
          className="px-10"
          onClick={handleSubmit}
          disabled={
            !isFormulaReady ||
            isSuggestionMissing ||
            isAwaitingGroup ||
            suggestAllocation.isPending ||
            reserveTokenForGroups.isPending
          }
        >
          {reserveTokenForGroups.isPending ? t('CONFIRMING') : t('CONFIRM')}
        </Button>
      </div>
    </div>
  );
}
