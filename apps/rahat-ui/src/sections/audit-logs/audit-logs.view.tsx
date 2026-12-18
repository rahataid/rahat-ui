'use client';

import { AccessDenied } from '@rahat-ui/auth';
import { isForbiddenError, useAuditLogs } from '@rahat-ui/query';
import { Button } from '@rahat-ui/shadcn/components/button';
import { ScrollArea, ScrollBar } from '@rahat-ui/shadcn/components/scroll-area';
import { Skeleton } from '@rahat-ui/shadcn/components/skeleton';
import {
  Table as TableComponent,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@rahat-ui/shadcn/components/table';
import { cn } from '@rahat-ui/shadcn/src';
import { AuditLogListItem } from '@rahat-ui/types';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import CustomPagination from '../../components/customPagination';
import AuditLogDetailSheet from './audit-log.detail-sheet';
import AuditLogsFilters from './audit-logs.filters';
import { useAuditLogFilters } from './hooks/useAuditLogFilters';
import { useAuditLogColumns } from './useAuditLogColumns';

const SKELETON_ROWS = 8;
const EMPTY_META = {
  total: 0,
  lastPage: 1,
  currentPage: 1,
  perPage: 50,
  prev: null,
  next: null,
};

export default function AuditLogsView() {
  const t = useTranslations('AUDIT_LOGS');
  const { filters, setFilters, reset, activeCount } = useAuditLogFilters();
  const { data, isLoading, isFetching, isPlaceholderData, error, refetch } =
    useAuditLogs(filters);
  const [selectedUuid, setSelectedUuid] = useState<string | null>(null);

  const columns = useAuditLogColumns();
  const rows: AuditLogListItem[] = data?.data ?? [];
  const meta = data?.meta;

  const table = useReactTable({
    manualPagination: true,
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.uuid,
  });

  if (isForbiddenError(error)) return <AccessDenied />;

  const page = filters.page ?? 1;
  const perPage = filters.perPage ?? 50;
  const lastPage = meta?.lastPage ?? 1;

  return (
    <div className="p-4 space-y-4">
      <div>
        <h1 className="font-semibold text-2xl text-label">{t('TITLE')}</h1>
        <p className="text-sm text-muted-foreground">{t('SUBTITLE')}</p>
      </div>

      <div className="border rounded-sm bg-card">
        <div className="p-4 border-b">
          <AuditLogsFilters
            filters={filters}
            setFilters={setFilters}
            reset={reset}
            activeCount={activeCount}
          />
        </div>

        <ScrollArea className="h-[calc(100vh-330px)] min-h-[320px]">
          <TableComponent
            className={cn(
              'transition-opacity',
              isFetching && isPlaceholderData && 'opacity-60',
            )}
          >
            <TableHeader className="bg-card sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} className="whitespace-nowrap">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                  <TableRow key={`skeleton-${i}`}>
                    {columns.map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-32 text-center"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-destructive">
                        {t('LOAD_ERROR')}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetch()}
                      >
                        {t('RETRY')}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="cursor-pointer"
                    data-state={
                      selectedUuid === row.id ? 'selected' : undefined
                    }
                    onClick={() => setSelectedUuid(row.id)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="align-top">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-32 text-center text-muted-foreground"
                  >
                    {t('NO_LOGS')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </TableComponent>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>

        <CustomPagination
          currentPage={page}
          perPage={perPage}
          meta={meta ?? EMPTY_META}
          total={meta?.total ?? 0}
          handleNextPage={() =>
            page < lastPage && setFilters({ page: page + 1 })
          }
          handlePrevPage={() => page > 1 && setFilters({ page: page - 1 })}
          handlePageSizeChange={(size) => setFilters({ perPage: Number(size) })}
        />
      </div>

      <AuditLogDetailSheet
        uuid={selectedUuid}
        onClose={() => setSelectedUuid(null)}
      />
    </div>
  );
}
