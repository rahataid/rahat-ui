'use client';

import { Badge } from '@rahat-ui/shadcn/components/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@rahat-ui/shadcn/components/tooltip';
import { cn } from '@rahat-ui/shadcn/src';
import { AuditOutcome } from '@rahat-ui/types';
import { useTranslations } from 'next-intl';

const OUTCOME_STYLES: Record<AuditOutcome, string> = {
  SUCCESS: 'bg-green-50 text-green-700 border-green-200 hover:bg-green-50',
  FAILED: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-50',
  DENIED: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50',
};

type Props = {
  outcome: AuditOutcome;
  statusCode?: number | null;
};

export default function AuditLogStatusBadge({ outcome, statusCode }: Props) {
  const t = useTranslations('AUDIT_LOGS');
  const badge = (
    <Badge
      variant="outline"
      className={cn('font-medium', OUTCOME_STYLES[outcome])}
    >
      {t(`OUTCOME_${outcome}`)}
    </Badge>
  );

  if (!statusCode) return badge;

  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">{badge}</span>
        </TooltipTrigger>
        <TooltipContent>
          {t('STATUS_CODE', { code: statusCode })}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
