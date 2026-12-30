import React, { useMemo } from 'react';
import {
  useApprovalFlowSettings,
  useGroupsReservedFunds,
  useLatestApprovals,
  usePagination,
} from '@rahat-ui/query';
import {
  ColumnFiltersState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table';
import {
  CustomPagination,
  DemoTable,
  Heading,
  SearchInput,
} from 'apps/rahat-ui/src/common';
import { UUID } from 'crypto';
import { useParams, useSearchParams } from 'next/navigation';
import { useFundManagementTableColumns } from '../columns/useFMColumns';
import { useTranslations } from 'next-intl';
import DisburseButton from '../components/disburse.button';

export default function FundManagementList() {
  const tGlobal = useTranslations('GLOBAL');
  const params = useParams();
  const searchParams = useSearchParams();
  const projectId = params.id as UUID;
  const t = useTranslations('AA_PROJECT');

  const {
    pagination,
    setNextPage,
    setPrevPage,
    setPerPage,
    setPagination,
    setFilters,
    filters,
  } = usePagination();
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const { data: groupsFundsData, isLoading } = useGroupsReservedFunds(
    projectId,
    {
      ...pagination,
      ...filters,
      sort: 'createdAt',
      order: 'desc',
    },
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});

  const rows = groupsFundsData?.response?.data;
  const approvalFlow = useApprovalFlowSettings(projectId);
  const approvals = useLatestApprovals(
    projectId,
    'DISBURSEMENT',
    (rows ?? []).map((row: { uuid: string }) => row.uuid),
  );
  const showApproval =
    approvalFlow.isEnabledFor('DISBURSEMENT') || approvals.byEntity.size > 0;
  const columns = useFundManagementTableColumns({
    approvals: approvals.byEntity,
    showApproval,
  });

  const metaData = useMemo(() => {
    const meta = groupsFundsData?.response?.meta;
    return {
      total: meta?.total || 0,
      currentPage: meta?.currentPage || 1, // Changed from 0 to 1
      lastPage: meta?.lastPage || 1, // Changed from 0 to 1
      perPage: meta?.perPage || 10, // Changed from 0 to 10
      next: meta?.next || null,
      prev: meta?.prev || null,
    };
  }, [groupsFundsData?.response?.meta]);

  const table = useReactTable({
    manualPagination: true,
    data: groupsFundsData?.response?.data || [],
    columns,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      columnVisibility,
      columnFilters,
    },
  });

  return (
    <div className="">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Heading
          title={t('FUND_MANAGEMENT_LIST')}
          titleStyle="text-lg"
          description={t('LIST_OF_ALL_THE_FUNDS_CREATED')}
        />
        {/* <DisburseButton /> */}
      </div>
      <SearchInput
        className="w-full mb-2"
        name={tGlobal('TITLE')}
        value={(table.getColumn('title')?.getFilterValue() as string) ?? ''}
        onSearch={(event) =>
          table.getColumn('title')?.setFilterValue(event.target.value)
        }
      />

      <DemoTable
        table={table}
        tableHeight="h-[calc(100vh-420px)]"
        tableClassName="min-w-[1000px]"
        loading={isLoading}
        message={t('NO_FUND_MANAGEMENT_LIST_AVAILABLE')}
      />
      <CustomPagination
        meta={metaData}
        handleNextPage={setNextPage}
        handlePrevPage={setPrevPage}
        handlePageSizeChange={setPerPage}
        currentPage={pagination.page}
        perPage={pagination.perPage}
        total={groupsFundsData?.response?.meta?.lastPage || 0}
      />
    </div>
  );
}
