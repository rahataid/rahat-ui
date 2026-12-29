import React from 'react';
import {
  ColumnFiltersState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table';
import { useFMDetailTableColumns } from '../columns/useFMDetailColumns';
import { useTranslations } from 'next-intl';
import {
  ClientSidePagination,
  DemoTable,
  Heading,
  SearchInput,
} from 'apps/rahat-ui/src/common';
import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';

interface IProps {
  group: any[];
  loading?: boolean;
  title: string;
  status?: string;
  numberOfTokens?: number;
  allocations?: Record<string, number> | null;
}

export default function FundManagementDetailTable({
  group,
  loading,
  title,
  numberOfTokens,
  allocations,
}: IProps) {
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const tokensPerBeneficiary =
    numberOfTokens && group?.length ? numberOfTokens / group.length : undefined;
  const columns = useFMDetailTableColumns(
    tokensPerBeneficiary,
    allocations,
  );
  const table = useReactTable({
    data: group || [],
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
    <div className="border rounded-sm p-4">
      <Heading
        title={<TruncatedCell text={title} maxLength={30} />}
        titleStyle="text-lg"
        description={t('DETAILED_VIEW_OF_THE_SELECTED_BENEFICIARY2')}
      />
      <SearchInput
        className="w-full mb-2"
        name={tg('WALLET_ADDRESS')}
        value={
          (table.getColumn('walletAddress')?.getFilterValue() as string) ?? ''
        }
        onSearch={(event) =>
          table.getColumn('walletAddress')?.setFilterValue(event.target.value)
        }
      />
      <DemoTable
        table={table}
        tableHeight="h-[calc(100vh-550px)]"
        loading={loading}
        message={tg('NO_DATA_AVAILABLE')}
      />
      <ClientSidePagination table={table} />
    </div>
  );
}
