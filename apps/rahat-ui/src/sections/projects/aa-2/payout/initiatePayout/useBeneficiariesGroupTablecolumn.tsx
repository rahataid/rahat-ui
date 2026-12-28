import { useTranslations } from 'next-intl';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { ColumnDef } from '@tanstack/react-table';
import CopyTooltip from 'apps/rahat-ui/src/common/copyTooltip';
import { TruncatedCell } from '../../stakeholders/component/TruncatedCell';

export default function useBeneficiariesGroupTableColumn({
  truncateWallet = false,
} = {}) {
  const tg = useTranslations('GLOBAL');
  const t = useTranslations('AA_PROJECT');
  const formatNum = useNumberFormat();
  const columns: ColumnDef<any>[] = [
    {
      accessorKey: 'walletAddress',
      header: tg('WALLET_ADDRESS'),
      cell: ({ row }) =>
        truncateWallet ? (
          <div className="flex items-center gap-2">
            <TruncatedCell
              text={row?.original?.walletAddress}
              maxLength={12}
            />
            <CopyTooltip
              value={row?.original?.walletAddress}
              uniqueKey={row.id}
            />
          </div>
        ) : (
          <div className="w-80">{row?.original?.walletAddress}</div>
        ),
    },
    {
      accessorKey: 'assignedTokens',
      header: t('TOTAL_TOKEN_ASSIGNED'),
      cell: ({ row }) => <div>{formatNum(row?.original?.assignedTokens)}</div>,
    },
  ];

  return columns;
}
