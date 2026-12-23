'use client';

import { useTranslations } from 'next-intl';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { Button } from 'libs/shadcn/src/components/ui/button';
import { Loader2, UserRound } from 'lucide-react';
import { useAssignGroupInkind, useGetBeneficiaryGroup } from '@rahat-ui/query';
import { useParams, useRouter } from 'next/navigation';
import { UUID } from 'crypto';
import { truncatedText } from 'apps/community-tool-ui/src/utils';
import { NoResult } from 'apps/rahat-ui/src/common';
import { TruncatedCell } from '../../stakeholders/component/TruncatedCell';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { DemoTable } from 'apps/rahat-ui/src/common';
import CopyTooltip from 'apps/rahat-ui/src/common/copyTooltip';
import { useBeneficiaryPiiColumns } from '../../beneficiary/pii/use.pii.columns';

interface AssignInkindSummary {
  inkindId: string;
  groupId: string;
  inkindName: string;
  groupName: string;
  availableStock: number;
  beneficiaryCount: number;
  mode?: string;
  vendorId?: string;
  vendorName?: string;
}

interface Props {
  formData: AssignInkindSummary;
  onSuccess: () => void;
  tab: string | null;
}

export default function AssignInkindConfirmation({
  formData,
  onSuccess,
  tab,
}: Props) {
  const tv = useTranslations('AA_PROJECT_WITH_GNOSIS');
  const tg = useTranslations('GLOBAL');
  const formatNum = useNumberFormat();
  const router = useRouter();
  const { id } = useParams();
  const projectUUID = id as UUID;
  const assignGroupInkind = useAssignGroupInkind(projectUUID);

  const group = useGetBeneficiaryGroup(formData.groupId as UUID);
  const rawData = group?.data;
  const beneficiaries: any[] =
    rawData?.data?.groupedBeneficiaries ?? rawData?.groupedBeneficiaries ?? [];
  const cardData = [
    { label: tv('INKIND_ITEM'), value: formData.inkindName },
    { label: tv('BENEFICIARY_GROUP'), value: formData.groupName },
    { label: tv('AVAILABLE_STOCK'), value: formatNum(formData.availableStock) },
    { label: tv('ASSIGN_MODE'), value: formData.mode ?? tv('ONLINE') },
    ...(formData.vendorName
      ? [{ label: tv('VENDOR'), value: formData.vendorName }]
      : []),
  ];

  // With personal data on, the list becomes a table with those columns.
  const piiColumns = useBeneficiaryPiiColumns((row) => row.Beneficiary);
  const table = useReactTable({
    data: beneficiaries,
    columns: [
      ...piiColumns,
      {
        id: 'walletAddress',
        header: tg('WALLET_ADDRESS'),
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <TruncatedCell
              text={row.original.Beneficiary?.walletAddress}
              maxLength={12}
            />
            <CopyTooltip
              value={row.original.Beneficiary?.walletAddress}
              uniqueKey={row.id}
            />
          </div>
        ),
      },
    ],
    getCoreRowModel: getCoreRowModel(),
  });

  const handleSubmit = async () => {
    try {
      await assignGroupInkind.mutateAsync({
        groupId: formData.groupId,
        inkindId: formData.inkindId,
        mode: formData.mode,
        ...(formData.vendorId ? { payoutProcessorId: formData.vendorId } : {}),
      });

      onSuccess();
    } catch {
      // Error handled by the mutation's onError toast
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-220px)] p-2">
      <div className="flex flex-col lg:flex-row gap-3 flex-1 min-h-0 overflow-y-auto lg:overflow-y-visible mb-3">
        <div
          className={`w-full shrink-0 lg:shrink p-4 rounded-md bg-gray-50 flex flex-col space-y-4 lg:overflow-y-auto ${
            piiColumns.length ? 'lg:w-2/5' : 'lg:w-[60%]'
          }`}
        >
          <p className="font-semibold text-sm mb-1">{tv('ASSIGNMENT_SUMMARY')}</p>
          {cardData.map((item) => (
            <div key={item.label}>
              <p className="text-sm text-muted-foreground">{item.label}</p>
              <TruncatedCell
                text={item.value as string}
                maxLength={30}
                className="text-lg font-semibold text-primary"
              />
            </div>
          ))}
        </div>

        <div
          className={`w-full min-w-0 shrink-0 lg:shrink p-4 rounded-md bg-gray-50 flex flex-col lg:min-h-0 ${
            piiColumns.length ? 'lg:w-3/5' : 'lg:w-[40%]'
          }`}
        >
          <p className="font-semibold text-sm mb-2">
            {tv('BENEFICIARIES_LIST', { count: formatNum(beneficiaries.length) })}
          </p>
          {group.isLoading || group.isFetching ? (
            <div className="flex items-center justify-center h-24">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : beneficiaries.length === 0 ? (
            <NoResult message={tv('NO_BENEFICIARIES_FOUND')} size="small" />
          ) : piiColumns.length > 0 ? (
            <DemoTable
              table={table}
              tableHeight="flex-1 min-h-0"
              fixedLayout={false}
              tableClassName="[&_td]:whitespace-nowrap"
            />
          ) : (
            <div className="flex flex-col divide-y overflow-y-auto flex-1">
              {beneficiaries.map((i: any) => (
                <div
                  key={i.Beneficiary?.walletAddress}
                  className="flex items-center gap-2 py-1.5 shrink-0"
                >
                  <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <p className="text-sm font-medium">
                    {truncatedText(i.Beneficiary?.walletAddress ?? '', 10)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end space-x-2 pt-3 border-t">
        <Button
          type="button"
          variant="secondary"
          className="px-10 rounded-sm"
          onClick={() =>
            router.push(`/projects/aa/${id}/inkind-management?tab=${tab}`)
          }
          disabled={assignGroupInkind.isPending}
        >
          {tg('CANCEL')}
        </Button>
        <Button
          className="px-10 rounded-sm"
          onClick={handleSubmit}
          disabled={assignGroupInkind.isPending}
        >
          {assignGroupInkind.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {tv('ASSIGNING')}
            </>
          ) : (
            tv('ASSIGN_INKIND')
          )}
        </Button>
      </div>
    </div>
  );
}
