'use client';

import { Badge } from '@rahat-ui/shadcn/components/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@rahat-ui/shadcn/components/tooltip';
import { AuditLogListItem } from '@rahat-ui/types';
import { ColumnDef } from '@tanstack/react-table';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import AuditLogStatusBadge from './audit-log.status-badge';

export const EXACT_TIME_FORMAT = 'MMM d, yyyy, h:mm:ss a';

/** Human label for who performed the action. */
export function useActorLabel() {
  const t = useTranslations('AUDIT_LOGS');
  return (
    log: Pick<AuditLogListItem, 'actorType' | 'actorName' | 'actorId'>,
  ) => {
    const name = log.actorName || log.actorId || '';
    switch (log.actorType) {
      case 'SERVICE':
        return t('SERVICE_NAME', { name });
      case 'APP':
        return t('APP_NAME', { name });
      case 'ANONYMOUS':
        return t('ANONYMOUS');
      default:
        return name || '—';
    }
  };
}

export function useAuditLogColumns(): ColumnDef<AuditLogListItem>[] {
  const t = useTranslations('AUDIT_LOGS');
  const actorLabel = useActorLabel();

  return useMemo<ColumnDef<AuditLogListItem>[]>(
    () => [
      {
        id: 'time',
        header: t('TIME'),
        cell: ({ row }) => {
          const date = new Date(row.original.occurredAt);
          return (
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="whitespace-nowrap text-muted-foreground">
                    {format(date, EXACT_TIME_FORMAT)}
                    {/* {formatDistanceToNowStrict(date, { addSuffix: true })} */}
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  {format(date, EXACT_TIME_FORMAT)}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        },
      },
      {
        id: 'user',
        header: t('USER'),
        cell: ({ row }) => {
          const log = row.original;
          const role = log.actorRoles?.[0];
          return (
            <div className="flex flex-col gap-1 min-w-[140px]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium truncate max-w-[180px]">
                  {actorLabel(log)}
                </span>
                {log.actorType === 'USER' && role && (
                  <Badge variant="secondary" className="font-normal">
                    {role}
                  </Badge>
                )}
              </div>
              {log.impersonatedBy && (
                <span className="text-xs text-muted-foreground">
                  {t('VIA', { name: log.impersonatedBy })}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: 'activity',
        header: t('ACTIVITY'),
        cell: ({ row }) => (
          <div className="flex flex-col min-w-[160px]">
            <span className="font-semibold">
              {row.original.actionLabel || row.original.action}
            </span>
            {row.original.module && (
              <span className="text-xs text-muted-foreground">
                {row.original.module}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'project',
        header: t('PROJECT'),
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {row.original.projectName || '—'}
          </span>
        ),
      },
      {
        id: 'details',
        header: t('DETAILS'),
        cell: ({ row }) => (
          <span
            className="block truncate max-w-[240px] lg:max-w-[360px]"
            title={row.original.summary || undefined}
          >
            {row.original.summary || '—'}
          </span>
        ),
      },
      {
        id: 'status',
        header: t('STATUS'),
        cell: ({ row }) => (
          <AuditLogStatusBadge
            outcome={row.original.outcome}
            statusCode={row.original.statusCode}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );
}
