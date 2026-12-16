'use client';
import { UUID } from 'crypto';
import { useTranslations } from 'next-intl';
import {
  ApprovalDecision,
  ApprovalEntityType,
  ApprovalRequest,
} from '@rahat-ui/query';
import {
  Card,
  CardContent,
  CardHeader,
} from '@rahat-ui/shadcn/src/components/ui/card';
import { Skeleton } from '@rahat-ui/shadcn/src/components/ui/skeleton';
import { Check, Clock, X } from 'lucide-react';
import { useDateFormat } from 'apps/rahat-ui/src/utils/i18n/date';
import { ApprovalBadge } from './approval-badge';
import { useApprovalSigning } from './use-approval-signing';

type Props = {
  projectUUID: UUID;
  entityType: ApprovalEntityType;
  latest?: ApprovalRequest;
  loading?: boolean;
};

type StepState = 'APPROVED' | 'REJECTED' | 'WAITING' | 'NOT_REACHED';

const STEP_ICON_STYLES: Record<StepState, string> = {
  APPROVED: 'bg-green-100 text-green-600',
  REJECTED: 'bg-red-100 text-red-600',
  WAITING: 'bg-orange-100 text-orange-600',
  NOT_REACHED: 'bg-gray-100 text-gray-400',
};

export function ApprovalPanel({
  projectUUID,
  entityType,
  latest,
  loading,
}: Props) {
  const t = useTranslations('APPROVALS');
  const formatDate = useDateFormat();
  const {
    request,
    flow,
    isLoading,
    layers,
    decisions,
    isLayerApprover,
    isRequester,
    alreadySigned,
    isOpen,
  } = useApprovalSigning(projectUUID, latest);

  if (loading || isLoading) return <ApprovalPanelSkeleton />;
  if (!request && (entityType === 'PAYOUT' || !flow.isEnabledFor(entityType))) {
    return null;
  }

  const byLevel = new Map(decisions.map((d) => [d.level, d]));
  const earlier = decisions.filter((d) => d.level > layers.length);

  const stepState = (level: number): StepState => {
    const decision = byLevel.get(level);
    if (decision) return decision.verdict;
    if (request?.status === 'PENDING' && level === request.approvedLevels + 1) {
      return 'WAITING';
    }
    return 'NOT_REACHED';
  };

  const decidedBy = (decision: ApprovalDecision) =>
    decision.decidedByName || t('UNKNOWN_USER');

  return (
    <Card className="rounded-md mb-4">
      <CardHeader className="flex flex-row items-start justify-between gap-4 p-4 pb-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold">{t('TITLE')}</h3>
            {request && <ApprovalBadge request={request} />}
          </div>
          <p className="text-sm text-muted-foreground">
            {request
              ? t('REQUESTED_BY', {
                  name: request.requestedByName || t('UNKNOWN_USER'),
                  date: formatDate(request.createdAt),
                })
              : t('NOT_REQUESTED', { count: layers.length })}
          </p>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2 space-y-3">
        {isOpen && isLayerApprover && (isRequester || alreadySigned) && (
          <p className="text-sm text-muted-foreground">
            {isRequester ? t('YOU_REQUESTED') : t('YOU_ALREADY_SIGNED')}
          </p>
        )}
        <ol className="space-y-2">
          {layers.map((layer) => {
            const state = stepState(layer.level);
            const decision = byLevel.get(layer.level);
            return (
              <li key={layer.level} className="flex items-start gap-3">
                <StepIcon state={state} level={layer.level} />
                <div className="text-sm">
                  <p className="font-medium">
                    {layer.label}
                    {layer.role && (
                      <span className="font-normal text-muted-foreground">
                        {' · '}
                        {layer.role}
                      </span>
                    )}
                  </p>
                  <p className="text-muted-foreground">
                    {decision
                      ? t(
                          decision.verdict === 'APPROVED'
                            ? 'STEP_APPROVED_BY'
                            : 'STEP_REJECTED_BY',
                          {
                            name: decidedBy(decision),
                            date: formatDate(decision.createdAt),
                          },
                        )
                      : t(
                          state === 'WAITING'
                            ? 'STEP_WAITING'
                            : 'STEP_NOT_REACHED',
                        )}
                  </p>
                  {decision?.note && (
                    <p
                      className={
                        decision.verdict === 'REJECTED'
                          ? 'text-red-600'
                          : 'text-gray-600'
                      }
                    >
                      “{decision.note}”
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {earlier.length > 0 && (
          <div className="border-t pt-3 text-sm">
            <p className="font-medium">{t('EARLIER_APPROVALS')}</p>
            <p className="text-muted-foreground mb-1">
              {t('EARLIER_APPROVALS_HINT')}
            </p>
            <ul className="space-y-1">
              {earlier.map((decision) => (
                <li key={decision.level} className="text-gray-600">
                  {decision.label}:{' '}
                  {t(
                    decision.verdict === 'APPROVED'
                      ? 'STEP_APPROVED_BY'
                      : 'STEP_REJECTED_BY',
                    {
                      name: decidedBy(decision),
                      date: formatDate(decision.createdAt),
                    },
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StepIcon({ state, level }: { state: StepState; level: number }) {
  return (
    <span
      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${STEP_ICON_STYLES[state]}`}
    >
      {state === 'APPROVED' ? (
        <Check size={14} />
      ) : state === 'REJECTED' ? (
        <X size={14} />
      ) : state === 'WAITING' ? (
        <Clock size={14} />
      ) : (
        level
      )}
    </span>
  );
}

function ApprovalPanelSkeleton() {
  return (
    <Card className="rounded-md mb-4">
      <CardHeader className="p-4 pb-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-2 h-4 w-56" />
      </CardHeader>
      <CardContent className="p-4 pt-2 space-y-2">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-6 w-64" />
      </CardContent>
    </Card>
  );
}
