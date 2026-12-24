import { DemoTable } from 'apps/rahat-ui/src/common';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  ColumnDef,
} from '@tanstack/react-table';
import { Badge } from '@rahat-ui/shadcn/components/badge';
import { useTranslations } from 'next-intl';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';

interface InKindItem {
  inkindName: string;
  availableAmount: number;
  assignedAmount?: number;
  inkindType: string;
  redeemedAmount: number;
  status: string;
}

const CELL = 'max-w-none px-2 first:pl-4 last:pr-4';
const NOWRAP_CELL = `${CELL} whitespace-nowrap`;

const InkindDetails = ({
  filteredInkinds,
}: {
  filteredInkinds: InKindItem[];
}) => {
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');
  const formatNum = useNumberFormat();
  const columns: ColumnDef<InKindItem>[] = [
    {
      header: t('INKIND_ITEM'),
      accessorKey: 'inkindName',
      meta: { className: `${CELL} break-words` },
    },
    {
      header: tg('TYPE'),
      accessorKey: 'inkindType',
      meta: { className: NOWRAP_CELL },
      cell: ({ row }) => {
        const type = row.original.inkindType;
        return (
          <div className="capitalize text-sm">
            {translateValue(tg, type, { fallback: type.replace('_', ' ') })}
          </div>
        );
      },
    },
    {
      header: t('ASSIGNED'),
      accessorKey: 'assignedAmount',
      meta: { className: CELL },
      cell: ({ row }) => {
        const assigned = row.original.assignedAmount;
        return <>{assigned != null ? formatNum(assigned) : '-'}</>;
      },
    },
    {
      header: t('REDEEMED'),
      accessorKey: 'redeemedAmount',
      meta: { className: CELL },
      cell: ({ row }) => <>{formatNum(row.original.redeemedAmount)}</>,
    },
    {
      header: t('AVAILABLE'),
      accessorKey: 'availableAmount',
      meta: { className: CELL },
      cell: ({ row }) => <>{formatNum(row.original.availableAmount)}</>,
    },
    {
      header: tg('STATUS'),
      accessorKey: 'status',
      meta: { className: NOWRAP_CELL },
      cell: ({ row }) => {
        const status = row.original.status;
        return (
          <Badge className="text-xs whitespace-nowrap">
            {status === 'REDEEMED' ? t('REDEEMED') : t('NOT_REDEEMED')}
          </Badge>
        );
      },
    },
  ];

  const table = useReactTable({
    data: filteredInkinds,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <>
      <h3 className="text-md font-semibold mb-3">{t('INKIND_BENEFITS')}</h3>
      <DemoTable table={table} tableHeight="max-h-80" fixedLayout={false} />
    </>
  );
};

export default InkindDetails;
