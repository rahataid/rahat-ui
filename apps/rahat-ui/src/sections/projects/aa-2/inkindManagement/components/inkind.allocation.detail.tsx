'use client';

import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { UUID } from 'crypto';
import {
  useGetGroupInkindLogs,
  PROJECT_SETTINGS_KEYS,
  useProjectSettingsStore,
} from '@rahat-ui/query';
import * as XLSX from 'xlsx';
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  ColumnDef,
  VisibilityState,
} from '@tanstack/react-table';
import {
  DemoTable,
  SearchInput,
  CustomPagination,
  HeaderWithBack,
  DataCard,
  SpinnerLoader,
  IconLabelBtn,
} from 'apps/rahat-ui/src/common';
import { Card, CardContent } from '@rahat-ui/shadcn/src/components/ui/card';
import { Eye, Package, ArrowUpDown, CloudDownloadIcon } from 'lucide-react';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import TooltipComponent from 'apps/rahat-ui/src/components/tooltip';
import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';
import { useDebounce } from 'apps/rahat-ui/src/utils/useDebouncehooks';
import { getExplorerUrl } from 'apps/rahat-ui/src/utils';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { useDateFormat } from 'apps/rahat-ui/src/utils/i18n/date';

import { AARoles, RoleAuth } from '@rahat-ui/auth';
import TooltipWrapper from 'apps/rahat-ui/src/components/tooltip.wrapper';
import { useBeneficiaryPiiColumns } from '../../beneficiary/pii/use.pii.columns';

type LogRow = {
  uuid: string;
  beneficiaryUuid: string;
  beneficiaryWalletAddress: string;
  beneficiaryPhone: string | null;
  beneficiaryName: string | null;
  beneficiary: unknown;
  vendorUuid: string;
  vendorName: string;
  vendorWalletAddress: string;
  quantity: number;
  txHash: string | null;
  redeemedAt?: string;
  otpExemptionReason: string | null;
  evidence?: { mediaUrl: string; filename?: string }[] | null;
};

function deriveStatus(
  allocated: number,
  redeemed: number,
): 'Not Started' | 'In Progress' | 'Completed' {
  if (redeemed === 0) return 'Not Started';
  if (redeemed >= allocated) return 'Completed';
  return 'In Progress';
}

const STATUS_STYLE: Record<string, string> = {
  'Not Started': 'bg-gray-200 text-gray-600',
  'In Progress': 'bg-yellow-100 text-yellow-600',
  Completed: 'bg-green-100 text-green-500',
};

function formatOtpReason(reason: string | null): string {
  if (!reason) return 'N/A';
  return reason.split('_').join(' ').toLowerCase();
}

function formatLogs(raw: any[]): LogRow[] {
  return raw.map((r) => ({
    uuid: r.uuid ?? r.id ?? '',
    beneficiaryUuid: r.beneficiary?.uuid ?? '',
    beneficiaryWalletAddress:
      r.beneficiary?.walletAddress ?? r.walletAddress ?? 'N/A',
    beneficiaryPhone: r.beneficiary?.phone ?? null,
    beneficiaryName: r.beneficiary?.name ?? null,
    beneficiary: r.beneficiary,
    vendorUuid: r.vendor?.uuid ?? '',
    vendorName: r.vendor?.name ?? 'N/A',
    vendorWalletAddress: r.vendor?.walletAddress ?? 'N/A',
    quantity: r.quantity ?? r.quantityDisbursed ?? 0,
    txHash: r.txHash ?? null,
    redeemedAt: r.redeemedAt ?? r.createdAt,
    otpExemptionReason: r.otpExemptionReason ?? null,
    evidence: r.evidence ?? null,
  }));
}

export default function InkindAllocationDetail() {
  const tv = useTranslations('AA_PROJECT_WITH_GNOSIS');
  const tg = useTranslations('GLOBAL');
  const formatDate = useDateFormat();
  const formatNum = useNumberFormat();
  const { id, allocationId } = useParams();
  const projectUUID = id as UUID;
  const router = useRouter();
  const sp = useSearchParams();

  const { settings } = useProjectSettingsStore((s) => ({
    settings: s.settings,
  }));

  const qGroupName = sp.get('groupName') ?? 'N/A';
  const qInkindType = sp.get('inkindType') ?? '';
  const qInkindAvailableStock = Number(sp.get('inkindAvailableStock') ?? 0);

  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'redeemedAt' | 'quantity'>('redeemedAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const debouncedSearch = useDebounce(search, 500);

  const { data: logsData, isLoading: logsLoading } = useGetGroupInkindLogs(
    projectUUID,
    allocationId as string,
    {
      search: debouncedSearch || undefined,
      sort,
      order,
      page,
      perPage,
    },
  );

  const groupInkind = logsData?.data?.groupInkind ?? null;
  const meta = logsData?.response?.meta ?? null;

  const groupName = groupInkind?.groupName ?? qGroupName;
  const inkindName = groupInkind?.inkindName ?? 'N/A';
  const inkindType = groupInkind?.inkindType ?? qInkindType;
  const inkindAvailableStock =
    inkindType === 'WALK_IN'
      ? qInkindAvailableStock
      : groupInkind?.inkindAvailableStock ?? qInkindAvailableStock;
  const quantityAllocated = groupInkind?.quantityAllocated ?? 0;
  const quantityRedeemed = groupInkind?.quantityRedeemed ?? 0;
  const totalBeneficiaries = groupInkind?.totalBeneficiaries ?? 0;

  const isWalkIn = inkindType === 'WALK_IN';
  const totalAvailableInkinds = isWalkIn
    ? inkindAvailableStock + quantityRedeemed
    : quantityAllocated;

  const {
    isFetching: isDownloading,
    refetch: fetchEntireLogs,
    data: entireLogsData,
  } = useGetGroupInkindLogs(
    projectUUID,
    allocationId as string,
    { sort, order },
    true,
    { enabled: false },
  );

  const exportTriggeredRef = useRef(false);

  useEffect(() => {
    if (!entireLogsData || !exportTriggeredRef.current) return;
    exportTriggeredRef.current = false;
    const raw = (entireLogsData as any)?.data?.logs;
    if (!Array.isArray(raw) || raw.length === 0) return;

    const groupInkindMeta = (entireLogsData as any)?.data?.groupInkind;
    const exportInkindName = groupInkindMeta?.inkindName ?? inkindName;
    const exportGroupName = groupInkindMeta?.groupName ?? groupName;

    const sheet1Headers = [
      'quantity',
      'redeemedAt',
      'txHash',
      'beneficiary name',
      'beneficiary walletAddress',
      'beneficiary phone',
      'vendor name',
      'evidence',
    ];

    const sheet1Data = [
      sheet1Headers,
      ...raw.map((r: any) => {
        const evidence = Array.isArray(r.evidence)
          ? r.evidence.map((e: any) => e.mediaUrl).join(', ')
          : 'N/A';
        return [
          String(r.quantity ?? r.quantityDisbursed ?? 0),
          r.redeemedAt ?? r.createdAt ?? 'N/A',
          r.txHash ?? 'N/A',
          r.beneficiary?.name ?? 'N/A',
          r.beneficiary?.walletAddress ?? r.walletAddress ?? 'N/A',
          r.beneficiary?.phone ?? 'N/A',
          r.vendor?.name ?? 'N/A',
          evidence,
        ];
      }),
    ];

    const sheet2Headers = [
      'Inkind name',
      'No of Beneficiaries',
      'Total inkinds',
      'Total redeemed',
    ];
    const sheet2Data = [
      sheet2Headers,
      [
        exportInkindName,
        String(totalBeneficiaries),
        String(totalAvailableInkinds),
        String(quantityRedeemed),
      ],
    ];

    const wb = XLSX.utils.book_new();

    const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);
    XLSX.utils.book_append_sheet(wb, ws1, 'Redemption Logs');

    const ws2 = XLSX.utils.aoa_to_sheet(sheet2Data);
    XLSX.utils.book_append_sheet(wb, ws2, 'Inkind details');

    const fileName = `${exportInkindName}-${exportGroupName}.xlsx`
      .replace(/\s+/g, '-')
      .toLowerCase();

    XLSX.writeFile(wb, fileName);
  }, [
    entireLogsData,
    inkindType,
    totalBeneficiaries,
    totalAvailableInkinds,
    quantityRedeemed,
    inkindName,
    groupName,
  ]);

  const handleDownloadReport = () => {
    exportTriggeredRef.current = true;
    fetchEntireLogs();
  };

  const inklindAllocationStats = [
    { name: tv('INKIND_NAME'), amount: inkindName },
    { name: tv('NO_OF_BENEFICIARIES'), amount: totalBeneficiaries },
    { name: tv('TOTAL_INKINDS'), amount: totalAvailableInkinds },
    { name: tv('TOTAL_REDEEMED'), amount: quantityRedeemed },
  ];

  const status = isWalkIn
    ? deriveStatus(totalAvailableInkinds, quantityRedeemed)
    : deriveStatus(quantityAllocated, quantityRedeemed);

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  const getTxUrl = (txHash?: string | null) =>
    getExplorerUrl({
      chainSettings:
        settings?.[projectUUID]?.[PROJECT_SETTINGS_KEYS.CHAIN_SETTINGS],
      target: 'tx',
      value: txHash || '',
    });

  const logRows = useMemo<LogRow[]>(() => {
    const raw = logsData?.data?.logs;
    return Array.isArray(raw) && raw.length > 0 ? formatLogs(raw) : [];
  }, [logsData]);

  const piiColumns = useBeneficiaryPiiColumns(
    (row) => row.beneficiary,
  ) as ColumnDef<LogRow>[];

  const columns: ColumnDef<LogRow>[] = [
    ...piiColumns,
    {
      accessorKey: 'beneficiaryWalletAddress',
      header: tv('BENEFICIARY_WALLET'),
      cell: ({ row }) => (
        <TruncatedCell
          text={row.original.beneficiaryWalletAddress}
          maxLength={18}
        />
      ),
    },
    {
      accessorKey: 'txHash',
      header: tv('TRANSACTION_HASH'),
      cell: ({ row }) => {
        const txHash = row.original.txHash;
        const txnUrl = getTxUrl(txHash);

        return txHash ? (
          <a
            href={txnUrl || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline cursor-pointer"
          >
            <TruncatedCell text={txHash} maxLength={18} />
          </a>
        ) : (
          <TruncatedCell text="N/A" maxLength={18} />
        );
      },
    },
    {
      accessorKey: 'vendorName',
      header: tv('VENDOR'),
      cell: ({ row }) => (
        <TruncatedCell text={row.original.vendorName} maxLength={20} />
      ),
    },
    {
      accessorKey: 'quantity',
      header: tv('QTY'),
      cell: ({ row }) => (
        <span className="font-semibold">{formatNum(row.original.quantity)}</span>
      ),
    },
    {
      accessorKey: 'redeemedAt',
      header: tv('REDEEMED_AT'),
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.redeemedAt
            ? formatDate(row.original.redeemedAt, 'MMM dd, yyyy, hh:mm a')
            : '—'}
        </span>
      ),
    },
    {
      accessorKey: 'otpExemptionReason',
      header: tv('SKIPPED_OTP'),
      cell: ({ row }) => {
        const reason = row.original.otpExemptionReason;
        const skipped = reason !== null;
        return <span>{skipped ? tg('YES') : tg('NO')}</span>;
      },
    },
    {
      id: 'actions',
      header: tg('ACTIONS'),
      enableHiding: false,
      cell: ({ row }) => {
        const r = row.original;
        const params = new URLSearchParams({
          beneficiaryWalletAddress: r.beneficiaryWalletAddress,
          beneficiaryPhone: r.beneficiaryPhone ?? '',
          beneficiaryName: r.beneficiaryName ?? '',
          vendorName: r.vendorName,
          vendorWalletAddress: r.vendorWalletAddress,
          txHash: r.txHash ?? '',
          quantity: String(r.quantity),
          redeemedAt: r.redeemedAt ?? '',
          otpExemptionReason: r.otpExemptionReason ?? '',
          inkindName,
          groupName,
          inkindType,
          inkindAvailableStock: String(inkindAvailableStock),
        });
        if (r.evidence?.length) {
          params.set('evidence', JSON.stringify(r.evidence));
        }
        return (
          <TooltipComponent
            Icon={Eye}
            tip={tv('VIEW_TRANSACTION_DETAILS')}
            iconStyle="hover:text-primary cursor-pointer"
            handleOnClick={() =>
              router.push(
                `/projects/aa/${id}/inkind-management/${allocationId}/transactions/${r.uuid}?${params}`,
              )
            }
          />
        );
      },
    },
  ];

  const table = useReactTable({
    data: logRows,
    columns,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    manualFiltering: true,
    state: { columnVisibility },
  });

  if (logsLoading) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <SpinnerLoader />
      </div>
    );
  }
  return (
    <div className="p-4">
      <div className="flex items-center justify-between ">
        <HeaderWithBack
          path={`/projects/aa/${id}/inkind-management?tab=inkindAllocation&mode=${
            sp.get('from') ?? 'online'
          }`}
          title={groupName}
          subtitle={tv('DISBURSEMENT_INFORMATION_FOR_THIS_GROUP_ALLOCATION')}
          status={tv(status.replace(/\s+/g, '_').toUpperCase())}
          badgeClassName={STATUS_STYLE[status]}
        />
        <div className="flex gap-4">
          <RoleAuth roles={[AARoles.ADMIN, AARoles.MANAGER]} hasContent={false}>
            <TooltipWrapper
              tip={meta?.total ? tv('EXPORT_INKIND_LOGS') : tg('NO_DATA_AVAILABLE')}
            >
              <IconLabelBtn
                Icon={CloudDownloadIcon}
                handleClick={handleDownloadReport}
                name={isDownloading ? tv('EXPORTING') : tv('EXPORT_INKIND_LOGS')}
                variant="outline"
                disabled={isDownloading || !meta?.total}
              />
            </TooltipWrapper>
          </RoleAuth>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        {inklindAllocationStats.map((card) => (
          <DataCard
            key={card.name}
            title={card.name}
            number={formatNum(card.amount)}
            className="border-solid rounded-sm"
            iconStyle="bg-white text-secondary-muted"
          />
        ))}
      </div>

      <Card className="rounded-sm">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Package className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-semibold text-sm">{tv('INKIND_LOGS')}</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            {tv('LIST_OF_ALL_BENEFICIARIES_WHO_RECEIVED')}
          </p>

          <div className="flex items-center gap-2 mb-3">
            <SearchInput
              className="flex-1"
              name={tv('SEARCH_BY_WALLET_NAME_PHONE')}
              value={search}
              onSearch={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1 text-sm"
              onClick={() => {
                setOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                setPage(1);
              }}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {order === 'desc' ? tv('DESC') : tv('ASC')}
            </Button>
          </div>

          <DemoTable
            table={table}
            tableHeight="h-[calc(100vh-520px)]"
            loading={logsLoading}
          />
          <CustomPagination
            currentPage={page}
            handleNextPage={() => setPage((p) => p + 1)}
            handlePrevPage={() => setPage((p) => Math.max(1, p - 1))}
            handlePageSizeChange={(size) => {
              setPerPage(size as number);
              setPage(1);
            }}
            meta={{
              total: meta?.total ?? logRows.length,
              currentPage: page,
              lastPage: meta?.lastPage ?? 1,
              perPage,
              next: meta?.next ?? null,
              prev: meta?.prev ?? null,
            }}
            perPage={perPage}
          />
        </CardContent>
      </Card>
    </div>
  );
}
