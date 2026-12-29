import React from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { Eye } from 'lucide-react';
import TooltipComponent from 'apps/rahat-ui/src/components/tooltip';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';

import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';
import CopyTooltip from 'apps/rahat-ui/src/common/copyTooltip';
import { useBeneficiaryPiiColumns } from '../../beneficiary/pii/use.pii.columns';

export const useFMDetailTableColumns = (
  tokensPerBeneficiary?: number,
  allocations?: Record<string, number> | null,
) => {
  const { id, fundId } = useParams();
  const router = useRouter();
  const tg = useTranslations('GLOBAL');
  const t = useTranslations('AA_PROJECT');
  const formatNum = useNumberFormat();
  const piiColumns = useBeneficiaryPiiColumns((row) => row.Beneficiary);
  const handleViewClick = (fmId: string) => {
    console.log('benefwallet', fmId);
    router.push(`/projects/aa/${id}/beneficiary/${fmId}?fundId=${fundId}`);
  };
  const columns: ColumnDef<any>[] = [
    ...piiColumns,
    {
      accessorKey: 'walletAddress',
      header: tg('WALLET_ADDRESS'),
      accessorFn: (row) => row.Beneficiary?.walletAddress ?? 'N/A',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <TruncatedCell
            text={row.original?.Beneficiary?.walletAddress}
            maxLength={15}
          />
          <CopyTooltip
            value={row.original?.Beneficiary?.walletAddress}
            uniqueKey={row.original?.uuid}
          />
        </div>
      ),
    },
    {
      accessorKey: 'tokensAssigned',
      header: t('TOKEN_AMOUNT'),
      cell: ({ row }) => {
        // Saved amounts win; reservations without them were split equally
        const amount = allocations
          ? allocations[row.original.beneficiaryId]
          : tokensPerBeneficiary;
        return <div>{amount != null ? formatNum(amount) : tg('N_A')}</div>;
      },
    },
    {
      id: 'actions',
      header: tg('ACTIONS'),
      enableHiding: false,
      cell: ({ row }) => {
        return (
          <div className="flex items-center gap-2">
            <TooltipComponent
              Icon={Eye}
              tip={tg('VIEW_DETAILS')}
              iconStyle="hover:text-primary cursor-pointer"
              handleOnClick={() => handleViewClick(row.original.beneficiaryId)}
            />
          </div>
        );
      },
    },
  ];
  return columns;
};
