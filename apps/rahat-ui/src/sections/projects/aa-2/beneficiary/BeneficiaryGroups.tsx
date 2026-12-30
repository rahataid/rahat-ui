'use client';
import {
  useBeneficiariesGroups,
  useBeneficiariesGroupStore,
} from '@rahat-ui/query';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { ScrollArea } from '@rahat-ui/shadcn/src/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@rahat-ui/shadcn/components/tooltip';
import { NoResult, SearchInput, SpinnerLoader } from 'apps/rahat-ui/src/common';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';
import { GroupPurpose } from 'apps/rahat-ui/src/constants/beneficiary.const';
import { UUID } from 'crypto';
import { LandmarkIcon, Loader2, Phone, Users, Banknote } from 'lucide-react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import React, { useCallback, useRef } from 'react';

const GroupName = ({ name }: { name: string }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = React.useState(false);
  const [truncated, setTruncated] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setTruncated(el.scrollWidth > el.clientWidth);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [name]);

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip
        open={open}
        onOpenChange={(next) => setOpen(next && truncated)}
      >
        <TooltipTrigger asChild>
          <p
            ref={ref}
            className={`min-w-0 flex-1 truncate text-base capitalize ${
              truncated ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            {name}
          </p>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          className="bg-secondary max-w-[min(24rem,calc(100vw-2rem))] [overflow-wrap:anywhere]"
        >
          <p className="text-xs font-medium capitalize">{name}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

const BeneficiaryGroups = () => {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const [filters, setFilters] = React.useState({ search: '' });
  const router = useRouter();
  const [limit, setLimit] = React.useState(20);
  const [visibleLimit, setVisibleLimit] = React.useState(20);
  const [allGroups, setAllGroups] = React.useState<any[]>([]);
  const [total, setTotal] = React.useState(0);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const tg = useTranslations('GLOBAL');
  const t = useTranslations('AA_PROJECT');
  const formatNum = useNumberFormat();

  const data = useBeneficiariesGroups(id as UUID, {
    page: 1,
    perPage: limit,
    sort: 'updatedAt',
    order: 'desc',
    ...filters,
  });

  const isLoading =
    allGroups.length === 0 && (data?.isLoading || data?.isFetching);
  const hasMore = visibleLimit < total;

  React.useEffect(() => {
    if (!data?.data?.data) return;
    setAllGroups(data.data.data);
    if (data?.data?.meta?.total != null) setTotal(data.data.meta.total);
  }, [data.dataUpdatedAt]);

  React.useEffect(() => {
    if (data.isFetching) return;
    if (allGroups.length < limit) return;
    if (limit >= total) return;
    if (limit >= visibleLimit + 9) return;
    setLimit((l) => l + 9);
  }, [data.isFetching, allGroups, limit, visibleLimit, total]);

  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      setVisibleLimit((v) => Math.min(v + 12, Math.max(allGroups.length, v)));
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, allGroups.length]);

  const visibleGroups = React.useMemo(
    () => allGroups.slice(0, visibleLimit),
    [allGroups, visibleLimit],
  );

  const handleSearch = useCallback(
    (event: React.ChangeEvent<HTMLInputElement> | null, key: string) => {
      const value = event?.target?.value ?? '';
      setFilters({ ...filters, [key]: value });
    },
    [filters, setFilters],
  );

  React.useEffect(() => {
    if (searchParams.get('tab') === 'beneficiaryGroups') {
      setFilters({ search: '' });
    }
  }, [searchParams]);
  return (
    <>
      <div className="p-4 rounded-sm border">
        <div className="flex justify-between space-x-2 items-center mb-4">
          <SearchInput
            className="w-full"
            name={tg('BENEFICIARY_GROUP')}
            onSearch={(e) => handleSearch(e, 'search')}
            value={filters?.search || ''}
          />
        </div>
        <ScrollArea className="h-[calc(100vh-305px)] mb-2">
          {isLoading ? (
            <SpinnerLoader />
          ) : visibleGroups.length > 0 ? (
            <div className="grid grid-cols-4 gap-4">
              {visibleGroups.map((i: any, index: number) => {
                const groupPurposeName = i?.groupPurpose
                  ? translateValue(tg, i.groupPurpose, {
                      fallback: i.groupPurpose.split('_')[0],
                    })
                  : undefined;
                return (
                  <div
                    key={index}
                    className="border shadow p-4 rounded-xl overflow-hidden"
                  >
                    <div className="flex flex-col space-y-2">
                      <div
                        className="cursor-pointer bg-secondary grid place-items-center h-28 rounded-sm"
                        onClick={() => {
                          router.push(
                            `/projects/aa/${id}/beneficiary/groupDetails/${i.uuid}`,
                          );
                        }}
                      >
                        <div className="bg-[#667085] text-white p-2 rounded-full">
                          <Users size={20} strokeWidth={2.5} />
                        </div>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <GroupName name={i?.name ?? tg('N_A')} />
                        {(i?.groupPurpose === GroupPurpose.BANK_TRANSFER ||
                          i?.groupPurpose === GroupPurpose.MOBILE_MONEY) && (
                          <span className="shrink-0">
                            {i?.groupPurpose === GroupPurpose.BANK_TRANSFER && (
                              <LandmarkIcon className="h-4 w-4 text-green-600" />
                            )}
                            {i?.groupPurpose === GroupPurpose.MOBILE_MONEY && (
                              <Phone className="h-4 w-4 text-green-600" />
                            )}
                          </span>
                        )}
                      </div>

                      <div className="flex text-sm text-gray-500 justify-between items-center">
                        <div className="flex items-center gap-1">
                          <Users size={18} strokeWidth={2} />
                          {formatNum(i?._count?.beneficiaries || 0)} {t('BENEFICIARIES')}
                        </div>

                        {i?.tokensReserved?.numberOfTokens && (
                          <div className="flex justify-center items-center gap-1">
                            <Banknote className="h-4 w-4" />
                            {formatNum(i?.tokensReserved?.numberOfTokens ?? 0)}
                          </div>
                        )}
                      </div>
                      {groupPurposeName && (
                        <div>
                          <Badge>{groupPurposeName}</Badge>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <NoResult message={t('NO_BENEFICIARY_GROUP_AVAILABLE')} />
          )}
          {hasMore && <div ref={sentinelRef} className="h-1" />}
          {hasMore && (
            <div className="flex justify-center py-4">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          )}
        </ScrollArea>
      </div>
    </>
  );
};

export default BeneficiaryGroups;
