'use client';
import { useTranslations } from 'next-intl';
import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';
import {
  useApprovalFlowSettings,
  useCompletePayout,
  useGetPayoutLogs,
  useLatestApprovals,
  usePagination,
  usePayoutExportLogs,
  usePayoutExportPdfFile,
  useSinglePayout,
  useTriggerForOnePayoutFailed,
  useTriggerForPayoutFailed,
  useTriggerPayout,
} from '@rahat-ui/query';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';

import {
  Back,
  CustomPagination,
  DataCard,
  DemoTable,
  Heading,
  SearchInput,
  TableLoader,
} from 'apps/rahat-ui/src/common';

import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@rahat-ui/shadcn/src/components/ui/dropdown-menu';
import TooltipWrapper from 'apps/rahat-ui/src/components/tooltip.wrapper';
import SelectComponent from 'apps/rahat-ui/src/common/select.component';
import { isCompleteBgStatus } from 'apps/rahat-ui/src/utils/get-status-bg';
import { useDebounce } from 'apps/rahat-ui/src/utils/useDebouncehooks';
import { UUID } from 'crypto';
import {
  ChevronDown,
  CircleCheckBig,
  CloudDownload,
  CloudUpload,
  Landmark,
  RotateCcw,
  Smartphone,
} from 'lucide-react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@rahat-ui/shadcn/src/components/ui/tabs';
import PayoutConfirmationDialog from './payoutTriggerConfirmationModel';
import { ApprovalPanel, ApprovalSignButtons, approvalGate } from '../../approvals';
import OtpConfirmDialog from './otpConfirmDialog';
import useBeneficiaryGroupDetailsLogColumns from './useBeneficiaryGroupDetailsLogColumns';
import { useBeneficiaryPiiColumns } from '../../beneficiary/pii/use.pii.columns';
import PayoutTimeline from './payout.timeline';
import * as XLSX from 'xlsx';
import { ONE_TOKEN_VALUE } from 'apps/rahat-ui/src/constants/aa.constants';
import { getPayoutTransactionStatusOptions } from './utils';
import { useDateFormat } from 'apps/rahat-ui/src/utils/i18n/date';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';
import { Can } from 'apps/rahat-ui/src/components/can';
import ConfirmationDialog from 'apps/rahat-ui/src/common/confirmationDialog';
import { useBoolean } from 'apps/rahat-ui/src/hooks/use-boolean';

export default function BeneficiaryGroupTransactionDetailsList() {
  const t = useTranslations('AA_PROJECT');
  const tv = useTranslations('AA_PROJECT_WITH_CASH_TRACKER');
  const tg = useTranslations('GLOBAL');
  const formatNum = useNumberFormat();
  const formatDate = useDateFormat();
  const params = useParams();
  const projectId = params.id as UUID;
  const payoutId = params.detailID as UUID;
  const searchParams = useSearchParams();
  const navigation = searchParams.get('from');
  const cancelConfirmDialog = useBoolean(false);

  const router = useRouter();
  const currentTab = searchParams.get('tab') || 'transactions';

  const handleTabChange = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', val);
    router.replace(`?${params.toString()}`, { scroll: false });
  };
  const {
    pagination,
    setNextPage,
    setPrevPage,
    setPerPage,
    setPagination,
    setFilters,
    filters,
  } = usePagination();

  const { data: payout, isLoading } = useSinglePayout(projectId, {
    uuid: payoutId,
  });
  const ta = useTranslations('APPROVALS');
  const approvalFlow = useApprovalFlowSettings(projectId);
  const approvals = useLatestApprovals(projectId, 'PAYOUT', [payoutId]);
  const approval = approvals.byEntity.get(payoutId);
  const gate = approvalGate(approval, approvalFlow.layerCount('PAYOUT'));
  const debounsSearch = useDebounce(filters, 500);
  const { data: payoutlogs, isLoading: payoutLogsLoading } = useGetPayoutLogs(
    projectId,
    {
      payoutUUID: payoutId,
      ...debounsSearch,
      page: pagination.page,
      perPage: pagination.perPage,
      sort: 'updatedAt',
      order: 'desc',
    },
  );

  const triggerForPayoutFailed = useTriggerForPayoutFailed();
  const triggerForOnePayoutFailed = useTriggerForOnePayoutFailed();
  const triggerPayout = useTriggerPayout();
  const cancelPayout = useCompletePayout();
  const retryOtpDialog = useBoolean(false);
  const [retryMode, setRetryMode] = React.useState<'bulk' | 'single'>('bulk');
  const [singleRetryUuid, setSingleRetryUuid] = React.useState<UUID | null>(
    null,
  );
  const piiColumns = useBeneficiaryPiiColumns((row) => row.Beneficiary);
  const logColumns = useBeneficiaryGroupDetailsLogColumns(
    payout?.type,
    (uuid: UUID) => {
      setSingleRetryUuid(uuid);
      setRetryMode('single');
      retryOtpDialog.onTrue();
    },
  );
  const { data: exportPayoutLogs } = usePayoutExportLogs({
    projectUUID: projectId,
    payoutUUID: payoutId,
  });
  const exportPdfFile = usePayoutExportPdfFile();
  const pdfDownloading = exportPdfFile.isPending;

  const handleDownload = () => {
    const correctedLogs = (exportPayoutLogs || []).map(
      (row: Record<string, unknown>) => {
        return {
          ...row,
          'Updated At': formatDate(row['Updated At'] as string),
        };
      },
    );
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(correctedLogs);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'FailedLogs');
    XLSX.writeFile(workbook, 'payout-logs.xlsx');
  };

  const handleDownloadPdf = async () => {
    const file = await exportPdfFile.mutateAsync({
      projectUUID: projectId,
      payoutUUID: payoutId,
      transactionType: debounsSearch?.transactionType || undefined,
      transactionStatus: debounsSearch?.transactionStatus || undefined,
      search: debounsSearch?.search || undefined,
      sort: 'updatedAt',
      order: 'desc',
    });
    const bytes = Uint8Array.from(atob(file.base64), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], {
      type: file.mimeType || 'application/pdf',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.filename || `payout-logs-${payoutId}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };
  const handleCompletePayout = () => {
    cancelPayout.mutateAsync({
      projectUUID: projectId,
      payload: {
        uuid: payoutId,
      },
    });
    cancelConfirmDialog.onFalse();
  };
  const table = useReactTable({
    manualPagination: true,
    data: payoutlogs?.data || [],
    columns: [...piiColumns, ...logColumns],
    getCoreRowModel: getCoreRowModel(),
  });

  const handleFilterChange = (event: any) => {
    if (event && event.target) {
      const { name, value } = event.target;
      const filterValue = value === 'ALL' ? '' : value;
      table.getColumn(name)?.setFilterValue(filterValue);
      setFilters({
        ...filters,
        [name]: filterValue,
      });
    }
    setPagination({
      ...pagination,
      page: 1,
    });
  };

  const handleConfirmRetryOtp = React.useCallback(
    async (otp: string) => {
      if (retryMode === 'single' && singleRetryUuid) {
        return triggerForOnePayoutFailed.mutateAsync({
          projectUUID: projectId,
          payload: {
            beneficiaryRedeemUuid: singleRetryUuid,
            otp,
          },
        });
      }
      return triggerForPayoutFailed.mutateAsync({
        projectUUID: projectId,
        payload: {
          payoutUUID: payoutId,
          otp,
        },
      });
    },
    [
      retryMode,
      singleRetryUuid,
      triggerForOnePayoutFailed,
      triggerForPayoutFailed,
      projectId,
      payoutId,
    ],
  );

  const handleTriggerPayout = React.useCallback(
    async (otp: string) => {
      return triggerPayout.mutateAsync({
        projectUUID: projectId,
        payload: {
          uuid: payoutId,
          otp,
        },
      });
    },
    [triggerPayout, projectId, payoutId],
  );

  const actualBudget =
    (payout?.beneficiaryGroupToken?.numberOfTokens ?? 0) * ONE_TOKEN_VALUE;
  const disbursedAmount = payout?.totalSuccessAmount ?? 0;
  const totalBeneficiaries =
    payout?.beneficiaryGroupToken?.beneficiaryGroup?._count?.beneficiaries ?? 0;
  const successfulTx = payout?.totalSuccessRequests ?? 0;
  const failedTx = payout?.totalFailedPayoutRequests ?? 0;
  const payoutTypeStr =
    (payout?.type === 'VENDOR' ? 'CVA' : payout?.type) || 'CVA';
  const rawMode =
    (payout?.type === 'VENDOR'
      ? payout?.mode
      : payout?.extras?.paymentProviderName) || 'ONLINE';
  const payoutMethodStr =
    rawMode.toUpperCase() === 'ONLINE'
      ? tg('ONLINE')
      : rawMode.toUpperCase() === 'OFFLINE'
        ? tg('OFFLINE')
        : rawMode;

  const payoutGapFormatted =
    payout?.payoutGap !== undefined &&
      payout?.payoutGap !== null &&
      payout?.payoutGap !== 'N/A' &&
      !isNaN(Number(payout.payoutGap))
      ? `${t('RS')} ${formatNum(payout.payoutGap)}`
      : 'N/A';

  const payoutStats = [
    {
      label: `${tv('AMOUNT_DISBURSED')} / ${t('BUDGET')}`,
      smallNumber: `${t('RS')} ${formatNum(disbursedAmount)} / ${formatNum(
        actualBudget,
      )}`,
      infoIcon: true,
      infoToolTip: tv('AMOUNT_DISBURSED_TOOLTIP'),
    },
    {
      label: tg('TOTAL_BENEFICIARIES'),
      smallNumber: formatNum(totalBeneficiaries),
      infoIcon: true,
      infoToolTip: tv('TOTAL_NO_OF_BENEFICIARIES_TOOLTIP'),
    },
    {
      label: `${tv('SUCCESS')} / ${tv('FAILED')}`,
      smallNumber: `${formatNum(successfulTx)} / ${formatNum(failedTx)}`,
      infoIcon: true,
      infoToolTip: tv('SUCCESSFUL_TRANSACTIONS_TOOLTIP'),
    },
    {
      label: tv('PAYOUT_GAP'),
      smallNumber: payoutGapFormatted,
      infoIcon: true,
      infoToolTip: tv('PAYOUT_GAP_TOOLTIP'),
    },
    {
      label: `${tv('PAYOUT_TYPE')} & ${tv('PAYOUT_METHOD')}`,
      infoIcon: true,
      infoToolTip: tv('PAYOUT_TYPE_TOOLTIP'),
      smallNumber: `${payoutTypeStr} (${payoutMethodStr}${payout?.type === 'VENDOR' && payout?.extras?.vendorName
        ? ` - ${payout.extras.vendorName}`
        : ''
        })`,
    },
  ];

  const handleSearch = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement> | null, key: string) => {
      const value = event?.target?.value ?? '';
      setFilters({ ...filters, [key]: value });
    },
    [filters],
  );

  const cancelDialog = () => {
    cancelConfirmDialog.onFalse();
  };
  const text = t('CANNOT_MARK_AS_COMPLETE_AS_FUND_IS_NOT_DISBURSED');

  return isLoading ? (
    <TableLoader />
  ) : (
    <div className="p-4 pb-0">
      <div className="flex flex-col space-y-0">
        <Back
          path={
            navigation === 'payoutOverview'
              ? `/projects/aa/${projectId}/payout?tab=payoutOverview`
              : `/projects/aa/${projectId}/payout?tab=payoutList`
          }
        />

        <div className="mt-4 flex justify-between items-center">
          <div>
            <Heading
              title={
                <TruncatedCell
                  text={`${payout?.beneficiaryGroupToken?.beneficiaryGroup?.name}`}
                  maxLength={30}
                  className="inline-block"
                />
              }
              description={tv('LIST_OF_ALL_THE_PAYOUT_TRANSACTION')}
              status={translateValue(tg, payout?.status, {
                fallbackStyle: 'raw',
              })
                ?.toLowerCase()
                .replace(/_/g, ' ')
                .replace(/^./, (char: string) => char.toUpperCase())}
              badgeClassName={isCompleteBgStatus(payout?.status)}
              totalBeneficiaries={
                payout?.beneficiaryGroupToken?.beneficiaryGroup?._count
                  ?.beneficiaries
              }
              totalSuccessAmount={payout?.totalSuccessAmount}
              isShowStats={true}
            />
          </div>
          {
            <div className="flex gap-2">
              {gate === 'WAITING' && approval && (
                <ApprovalSignButtons projectUUID={projectId} request={approval} />
              )}
              <Can action={ACTIONS.UPDATE} subject={SUBJECTS.PAYOUT}>
                <TooltipWrapper
                  tip={`${
                    payout?.status === 'REJECTED'
                      ? ta('PAYOUT_REJECTED_HINT')
                      : payout?.status === 'COMPLETED'
                      ? t('PAYOUT_ALREADY_COMPLETED')
                      : !payout?.beneficiaryGroupToken?.isDisbursed
                      ? t('CANNOT_MARK_AS_COMPLETE_AS_FUND_IS_NOT_DISBURSED')
                      : t('MARK_AS_COMPLETED_TOOLTIP')
                  }`}
                >
                  <Button
                    className={`gap-2 text-sm `}
                    onClick={() => cancelConfirmDialog.onTrue()}
                    disabled={
                      cancelPayout.isPending ||
                      payout?.status === 'COMPLETED' ||
                      payout?.status === 'REJECTED' ||
                      !payout?.beneficiaryGroupToken?.isDisbursed
                    }
                    variant={'default'}
                  >
                    <CircleCheckBig className={'w-4 h-4'} />
                    {t('MARK_AS_COMPLETED')}
                  </Button>
                </TooltipWrapper>
              </Can>

              <PayoutConfirmationDialog
                projectId={projectId}
                onConfirm={handleTriggerPayout}
                payoutData={payout}
                approvalGate={gate}
              />
              <OtpConfirmDialog
                projectId={projectId}
                open={retryOtpDialog.value}
                onOpenChange={(open) =>
                  open ? retryOtpDialog.onTrue() : retryOtpDialog.onFalse()
                }
                title={
                  retryMode === 'single'
                    ? tg('RETRY')
                    : tv('RETRY_FAILED_REQUESTS')
                }
                description={tv('PLEASE_ENTER_DIGIT_PIN', { length: 4 })}
                summary={
                  retryMode === 'single' ? (
                    <div className="flex justify-between gap-2">
                      <span className="font-medium">
                        {tv('BENEFICIARY_WALLET_ADDRESS')}
                      </span>
                      <span className="truncate max-w-52">
                        {payoutlogs?.data?.find(
                          (row: any) => row.uuid === singleRetryUuid,
                        )?.beneficiaryWalletAddress ?? singleRetryUuid}
                      </span>
                    </div>
                  ) : (
                    <div className="flex justify-between">
                      <span className="font-medium">
                        {tv('FAILED_TRANSACTIONS')}
                      </span>
                      <span>
                        {formatNum(payout?.totalFailedPayoutRequests ?? 0)}
                      </span>
                    </div>
                  )
                }
                confirmLabel={tg('RETRY')}
                onConfirm={handleConfirmRetryOtp}
              />
              {payout?.type === 'FSP' && (
                <Can action={ACTIONS.ACTIVATE} subject={SUBJECTS.PAYOUT}>
                  <Button
                    className={`gap-2 text-sm ${
                      payout?.hasFailedPayoutRequests === false && 'hidden'
                    }`}
                    onClick={() => {
                      setRetryMode('bulk');
                      retryOtpDialog.onTrue();
                    }}
                    disabled={
                      triggerForPayoutFailed.isPending ||
                      payout?.status === 'COMPLETED'
                    }
                  >
                    <RotateCcw
                      className={`${triggerForPayoutFailed.isPending ? 'animate-spin' : ''
                        } w-4 h-4`}
                    />
                    {tv('RETRY_FAILED_REQUESTS')}
                  </Button>
                </Can>
              )}

              {payout?.type === 'FSP' &&
                gate !== 'REJECTED' &&
                (payout?.extras?.paymentProviderName ===
                  'Manual Bank Transfer' ||
                  payout?.extras?.paymentProviderName === 'Manual') && (
                  <Can action={ACTIONS.UPDATE} subject={SUBJECTS.PAYOUT}>
                    <TooltipWrapper
                      tip={
                        gate === 'WAITING'
                          ? ta('PAYOUT_WAITING_HINT')
                          : tv('PAYOUT_CANNOT_BE_VERIFIED')
                      }
                      disable={
                        payout?.beneficiaryGroupToken?.isDisbursed &&
                        gate !== 'WAITING'
                      }
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            className={`gap-2 text-sm w-56 justify-between ${payout?.status === 'COMPLETED' && 'hidden'
                              } `}
                            disabled={
                              !payout?.beneficiaryGroupToken?.isDisbursed ||
                              payout?.status === 'COMPLETED' ||
                              gate === 'WAITING'
                            }
                            variant={'outline'}
                          >
                            <span className="flex items-center gap-2">
                              <CloudUpload className="w-4 h-4" />
                              {tv('VERIFY_MANUAL_PAYOUT')}
                            </span>
                            <ChevronDown className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                          <DropdownMenuItem
                            className="gap-2"
                            onClick={() =>
                              router.push(
                                `/projects/aa/${projectId}/payout/details/${payoutId}/verify?matchBy=bankAccount`,
                              )
                            }
                          >
                            <Landmark className="w-4 h-4" />
                            {tv('BANK_ACCOUNT')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2"
                            onClick={() =>
                              router.push(
                                `/projects/aa/${projectId}/payout/details/${payoutId}/verify?matchBy=phoneNumber`,
                              )
                            }
                          >
                            <Smartphone className="w-4 h-4" />
                            {tg('PHONE_NUMBER')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TooltipWrapper>
                  </Can>
                )}
              {payout?.type === 'VENDOR' && (
                <Button
                  className={`gap-2 text-sm ${payoutlogs?.data?.length === 0 && 'hidden'
                    }`}
                  onClick={handleDownloadPdf}
                  disabled={pdfDownloading}
                  variant={'outline'}
                >
                  <CloudDownload
                    className={`w-4 h-4 ${pdfDownloading ? 'animate-spin' : ''
                      }`}
                  />
                  {tv('DOWNLOAD_PAYOUT_PDF')}
                </Button>
              )}
              <Button
                className={`gap-2 text-sm ${payoutlogs?.data?.length === 0 && 'hidden'
                  }`}
                onClick={handleDownload}
                variant={'outline'}
              >
                <CloudDownload className={`w-4 h-4`} />
                {tv('DOWNLOAD_PAYOUT_LOGS')}
              </Button>
            </div>
          }
        </div>

        <div className="mt-4">
          <ApprovalPanel
            projectUUID={projectId}
            entityType="PAYOUT"
            latest={approval}
            loading={approvals.isLoading}
          />
        </div>

        <div
          className={`mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 ${
            payout?.groupGap ||
            payout?.extras?.group_gap ||
            payout?.type === 'VENDOR'
              ? 'xl:grid-cols-6 lg:grid-cols-3'
              : 'xl:grid-cols-5 lg:grid-cols-3'
          } gap-3 items-stretch`}
        >
          {payoutStats?.map((item) => (
            <DataCard
              key={item.label}
              title={item.label}
              className="rounded-sm min-h-[68px] h-full border-gray-200"
              infoIcon={item.infoIcon}
              infoTooltip={item.infoToolTip}
              badge={(item as any).badge}
              smallNumber={item.smallNumber}
            />
          ))}

          {(payout?.groupGap || payout?.extras?.group_gap) && (
            <DataCard
              title={tv('GROUP_GAP')}
              smallNumber={formatNum(
                (payout?.groupGap ?? payout?.extras?.group_gap) ?? 0,
              )}
              className="rounded-sm min-h-[68px] h-full border-gray-200"
              infoIcon={true}
              infoTooltip={tv('GROUP_GAP_TOOLTIP')}
            />
          )}
          {payout?.type === 'VENDOR' && (
            <DataCard
              title={tv('TOTAL_SKIP_OTP')}
              smallNumber={formatNum(payout?.totalSkipOtp ?? 0)}
              className="rounded-sm min-h-[68px] h-full border-gray-200"
              infoIcon={true}
              infoTooltip={tv('TOTAL_SKIP_OTP_TOOLTIP')}
            />
          )}
        </div>
      </div>

      <Tabs
        value={currentTab}
        onValueChange={handleTabChange}
        className="w-full mt-4"
      >
        <div className="flex items-center justify-between mb-2">
          <TabsList className="border bg-secondary rounded h-[clamp(28px,3vw,36px)]">
            <TabsTrigger
              value="transactions"
              className="data-[state=active]:bg-white text-[clamp(11px,1vw,14px)] h-[clamp(23px,3vw,28px)]"
            >
              {tg('TRANSACTIONS')}
            </TabsTrigger>
            <TabsTrigger
              value="timeline"
              className="data-[state=active]:bg-white text-[clamp(11px,1vw,14px)] h-[clamp(23px,3vw,28px)]"
            >
              {tg('TIMELINE')}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="transactions" className="mt-0 space-y-2">
          <div className="rounded-sm border border-gray-100 space-y-2 p-2">
            <div className="flex gap-2">
              <SearchInput
                className="w-full flex-[4]"
                name="search"
                placeholder={tv('SEARCH_BENEFICIARY_WALLET')}
                onSearch={(e) => handleSearch(e, 'search')}
                value={filters?.search || ''}
              />

              {payout?.type === 'FSP' &&
                payout?.extras?.paymentProviderType !==
                'manual_bank_transfer' && (
                  <SelectComponent
                    name={tv('TRANSACTION_TYPE')}
                    options={[
                      'ALL',
                      'TOKEN_TRANSFER',
                      'FIAT_TRANSFER',
                      'VENDOR_REIMBURSEMENT',
                    ]}
                    labels={{
                      ALL: tg('ALL'),
                      TOKEN_TRANSFER: tg('TOKEN_TRANSFER'),
                      FIAT_TRANSFER: tg('FIAT_TRANSFER'),
                      VENDOR_REIMBURSEMENT: tg('VENDOR_REIMBURSEMENT'),
                    }}
                    onChange={(value) =>
                      handleFilterChange({
                        target: { name: 'transactionType', value },
                      })
                    }
                    value={filters?.transactionType || ''}
                    className="flex-[1]"
                  />
                )}

              <SelectComponent
                name={tg('STATUS')}
                options={
                  getPayoutTransactionStatusOptions(
                    payout?.type,
                    payout?.extras?.paymentProviderType,
                  ) as string[]
                }
                labels={{
                  ALL: tg('ALL'),
                  PENDING: tg('PENDING'),
                  COMPLETED: tg('COMPLETED'),
                  FAILED: tg('FAILED'),
                  FIAT_TRANSACTION_INITIATED: tg('FIAT_TRANSACTION_INITIATED'),
                  FIAT_TRANSACTION_COMPLETED: tg('FIAT_TRANSACTION_COMPLETED'),
                  FIAT_TRANSACTION_FAILED: tg('FIAT_TRANSACTION_FAILED'),
                  TOKEN_TRANSACTION_INITIATED: tg(
                    'TOKEN_TRANSACTION_INITIATED',
                  ),
                  TOKEN_TRANSACTION_COMPLETED: tg(
                    'TOKEN_TRANSACTION_COMPLETED',
                  ),
                  TOKEN_TRANSACTION_FAILED: tg('TOKEN_TRANSACTION_FAILED'),
                }}
                onChange={(value) =>
                  handleFilterChange({
                    target: { name: 'transactionStatus', value },
                  })
                }
                value={filters?.transactionStatus || ''}
                className="flex-[1]"
              />
            </div>
            <DemoTable
              table={table}
              loading={payoutLogsLoading}
              tableHeight="h-[max(280px,calc(100vh-600px))]"
              // Scroll sideways rather than squeeze the extra columns.
              tableClassName={piiColumns.length ? 'min-w-[880px]' : ''}
            />

            <CustomPagination
              currentPage={pagination.page}
              handleNextPage={setNextPage}
              handlePrevPage={setPrevPage}
              handlePageSizeChange={setPerPage}
              setPagination={setPagination}
              meta={
                (payoutlogs?.response?.meta as any) || {
                  total: 0,
                  currentPage: 0,
                }
              }
              perPage={pagination?.perPage}
              total={payoutlogs?.response?.meta?.total || 0}
              pageSizes={['10', '20', '50', '100', '250', '500', '1000']}
            />
          </div>
        </TabsContent>

        <TabsContent value="timeline" className="mt-0">
          <PayoutTimeline
            payout={payout}
            logs={
              exportPayoutLogs?.length
                ? exportPayoutLogs
                : payoutlogs?.data || []
            }
            loading={payoutLogsLoading}
            projectId={projectId}
          />
        </TabsContent>
      </Tabs>
      <ConfirmationDialog
        isConfirmationDialogOpen={cancelConfirmDialog.value}
        onCancel={cancelDialog}
        onConfirm={handleCompletePayout}
        dialogTitle={t('MARK_AS_COMPLETED')}
        dialogMessage={t('COMPLETE_PAYOUT_ALERT_DESCRIPTION')}
      />
    </div>
  );
}
