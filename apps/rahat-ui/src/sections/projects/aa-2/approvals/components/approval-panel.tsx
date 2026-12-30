'use client';
import { UUID } from 'crypto';
import { useTranslations } from 'next-intl';
import {
  ApprovalDecision,
  ApprovalEntityType,
  ApprovalLayerRef,
  ApprovalRequest,
} from '@rahat-ui/query';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import {
  Card,
  CardContent,
  CardHeader,
} from '@rahat-ui/shadcn/src/components/ui/card';
import { Skeleton } from '@rahat-ui/shadcn/src/components/ui/skeleton';
import { Check, Clock, X } from 'lucide-react';
import { useDateFormat } from 'apps/rahat-ui/src/utils/i18n/date';
import { ApprovalBadge } from './approval-badge';
import {
  ApprovalHistoryEntry,
  StepState,
  approvalHistory,
  stepState,
} from './approval-history';
import { APPROVAL_BADGE_STYLES } from './approval-status';
import { stepsPerRow, useElementWidth } from './approval-stepper';
import { useApprovalSigning } from './use-approval-signing';

type Props = {
  projectUUID: UUID;
  entityType: ApprovalEntityType;
  latest?: ApprovalRequest;
  loading?: boolean;
  started?: boolean;
};

type HistoryState = Exclude<StepState, 'NOT_REACHED'>;

const STEP_STYLES: Record<StepState, string> = {
  APPROVED: 'bg-green-500 text-white',
  REJECTED: 'bg-red-500 text-white',
  WAITING: 'bg-orange-500 text-white ring-4 ring-orange-100',
  NOT_REACHED: 'border border-gray-200 bg-gray-50 text-gray-400',
};

const STEP_TEXT: Record<StepState, string> = {
  APPROVED: 'STATE_APPROVED',
  REJECTED: 'STATE_REJECTED',
  WAITING: 'STEP_WAITING',
  NOT_REACHED: 'STEP_NOT_REACHED',
};

const HISTORY_ICON_STYLES: Record<HistoryState, string> = {
  APPROVED: 'bg-green-100 text-green-600',
  REJECTED: 'bg-red-100 text-red-600',
  WAITING: 'bg-orange-100 text-orange-500',
};

const HISTORY_BADGE_TEXT: Record<HistoryState, string> = {
  APPROVED: 'STATE_APPROVED',
  REJECTED: 'STATE_REJECTED',
  WAITING: 'HISTORY_PENDING',
};

export function ApprovalPanel({
  projectUUID,
  entityType,
  latest,
  loading,
  started,
}: Props) {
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
  // It already ran without approval, so there is nothing to show.
  if (started && !approvalHistory(request, layers, decisions).length) {
    return null;
  }

  return (
    <ApprovalPanelView
      request={request}
      layers={layers}
      decisions={decisions}
      isLayerApprover={isLayerApprover}
      isRequester={isRequester}
      alreadySigned={alreadySigned}
      isOpen={isOpen}
    />
  );
}

type ViewProps = {
  request?: ApprovalRequest;
  layers: ApprovalLayerRef[];
  decisions: ApprovalDecision[];
  isLayerApprover: boolean;
  isRequester: boolean;
  alreadySigned: boolean;
  isOpen: boolean;
};

export function ApprovalPanelView({
  request,
  layers,
  decisions,
  isLayerApprover,
  isRequester,
  alreadySigned,
  isOpen,
}: ViewProps) {
  const t = useTranslations('APPROVALS');
  const formatDate = useDateFormat();
  const history = approvalHistory(request, layers, decisions);
  const requestedBy = request?.requestedByName || t('UNKNOWN_USER');
  const [stepsRef, stepsWidth] = useElementWidth<HTMLDivElement>();
  const perRow = stepsPerRow(stepsWidth, layers.length);

  return (
    <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="flex flex-col rounded-md lg:col-span-2">
        <CardHeader className="space-y-1 p-4 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">{t('TITLE')}</h3>
            {request && <ApprovalBadge request={request} />}
          </div>
          <p className="text-sm text-muted-foreground">
            {request
              ? t('REQUESTED_BY', {
                  name: requestedBy,
                  date: formatDate(request.createdAt),
                })
              : t('NOT_REQUESTED', { count: layers.length })}
          </p>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-center gap-3 p-4 pt-2">
          {isOpen && isLayerApprover && (isRequester || alreadySigned) && (
            <p className="text-sm text-muted-foreground">
              {isRequester ? t('YOU_REQUESTED') : t('YOU_ALREADY_SIGNED')}
            </p>
          )}
          <div ref={stepsRef}>
            <ol className={perRow ? 'flex flex-wrap gap-y-4' : 'flex flex-col'}>
              {layers.map((layer, index) => (
                <Step
                  key={layer.level}
                  layer={layer}
                  state={stepState(request, decisions, layer.level)}
                  linked={
                    index < layers.length - 1 &&
                    (!perRow || (index + 1) % perRow !== 0)
                  }
                  perRow={perRow}
                />
              ))}
            </ol>
          </div>
        </CardContent>
      </Card>

      <Card className="flex flex-col rounded-md">
        <CardHeader className="p-4 pb-2">
          <h3 className="text-base font-semibold">{t('HISTORY_TITLE')}</h3>
        </CardHeader>
        <CardContent className="relative flex-1 p-0 lg:min-h-[10rem]">
          <div className="px-4 pb-4 pt-2 lg:absolute lg:inset-0 lg:overflow-y-auto">
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t('HISTORY_EMPTY')}
              </p>
            ) : (
              <ol className="space-y-3">
                {history.map((entry) => (
                  <HistoryItem
                    key={
                      entry.kind === 'PENDING'
                        ? 'pending'
                        : `${entry.decision.level}-${entry.decision.createdAt}`
                    }
                    entry={entry}
                    requestedBy={requestedBy}
                  />
                ))}
              </ol>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Step({
  layer,
  state,
  linked,
  perRow,
}: {
  layer: ApprovalLayerRef;
  state: StepState;
  linked: boolean;
  perRow: number;
}) {
  const t = useTranslations('APPROVALS');
  const line = state === 'APPROVED' ? 'bg-green-500' : 'bg-gray-200';
  const stateText = t(STEP_TEXT[state] as never);

  if (perRow) {
    return (
      <li
        className="relative flex min-w-0 flex-col items-center px-1 text-center"
        style={{ width: `${100 / perRow}%` }}
      >
        {linked && (
          <span
            aria-hidden
            className={`absolute left-1/2 top-4 h-0.5 w-full ${line}`}
          />
        )}
        <StepIcon state={state} level={layer.level} />
        <p
          className="mt-1.5 w-full truncate text-sm font-semibold"
          title={layer.label}
        >
          {layer.label}
        </p>
        {layer.role && (
          <p
            className="w-full truncate text-xs text-muted-foreground"
            title={layer.role}
          >
            {layer.role}
          </p>
        )}
        <p className="text-xs text-muted-foreground">{stateText}</p>
      </li>
    );
  }

  return (
    <li className="relative flex items-start gap-3 pb-3 last:pb-0">
      {linked && (
        <span
          aria-hidden
          className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${line}`}
        />
      )}
      <StepIcon state={state} level={layer.level} />
      <p className="min-w-0 flex-1 break-words pt-1.5 text-sm">
        <span className="font-semibold">{layer.label}</span>
        {layer.role && (
          <span className="text-muted-foreground">
            {' · '}
            {layer.role}
          </span>
        )}
      </p>
      <span className="shrink-0 pt-2 text-xs text-muted-foreground">
        {stateText}
      </span>
    </li>
  );
}

function StepIcon({ state, level }: { state: StepState; level: number }) {
  return (
    <span
      className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${STEP_STYLES[state]}`}
    >
      {state === 'APPROVED' ? (
        <Check size={16} />
      ) : state === 'REJECTED' ? (
        <X size={16} />
      ) : state === 'WAITING' ? (
        <Clock size={16} />
      ) : (
        level
      )}
    </span>
  );
}

function HistoryItem({
  entry,
  requestedBy,
}: {
  entry: ApprovalHistoryEntry;
  requestedBy: string;
}) {
  const t = useTranslations('APPROVALS');
  const formatDate = useDateFormat();

  const state: HistoryState =
    entry.kind === 'PENDING' ? 'WAITING' : entry.decision.verdict;
  const label =
    entry.kind === 'PENDING' ? entry.layer.label : entry.decision.label;
  const role = entry.layer?.role;
  const signer =
    entry.kind === 'DECISION'
      ? entry.decision.decidedByName || t('UNKNOWN_USER')
      : '';

  const text =
    entry.kind === 'PENDING'
      ? entry.requested
        ? t('HISTORY_REQUESTED_BY', { name: requestedBy })
        : t('WAITING_FOR', { label: entry.layer.role || entry.layer.label })
      : t(
          entry.decision.verdict === 'APPROVED'
            ? 'HISTORY_APPROVED_BY'
            : 'HISTORY_REJECTED_BY',
          { name: signer },
        );
  const date =
    entry.kind === 'PENDING' ? entry.since : entry.decision.createdAt;
  const note = entry.kind === 'DECISION' ? entry.decision.note : null;

  return (
    <li className="flex gap-3">
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${HISTORY_ICON_STYLES[state]}`}
      >
        {state === 'APPROVED' ? (
          <Check size={14} />
        ) : state === 'REJECTED' ? (
          <X size={14} />
        ) : (
          <Clock size={14} />
        )}
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
          <p className="min-w-0 break-words font-semibold">
            {label}
            {/* {role && ` · ${role}`} */}
            {entry.kind === 'DECISION' && entry.removed && (
              <span className="font-normal text-muted-foreground">
                {' · '}
                {t('HISTORY_REMOVED_LAYER')}
              </span>
            )}
          </p>
          <Badge className={`shrink-0 ${APPROVAL_BADGE_STYLES[state]}`}>
            {t(HISTORY_BADGE_TEXT[state] as never)}
          </Badge>
        </div>
        <p>{text}</p>
        {note && (
          <p
            className={state === 'REJECTED' ? 'text-red-600' : 'text-gray-600'}
          >
            “{note}”
          </p>
        )}
        <p className="text-xs text-muted-foreground">{formatDate(date)}</p>
      </div>
    </li>
  );
}

function ApprovalPanelSkeleton() {
  return (
    <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="rounded-md lg:col-span-2">
        <CardHeader className="space-y-2 p-4 pb-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent className="flex justify-around p-4 pt-2">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </CardContent>
      </Card>
      <Card className="rounded-md">
        <CardHeader className="p-4 pb-2">
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <Skeleton className="h-12 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}
