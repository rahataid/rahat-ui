'use client';

import { useTranslations } from 'next-intl';
import React, { useMemo, useState } from 'react';
import { useBoolean } from 'apps/rahat-ui/src/hooks/use-boolean';
import {
  Mail,
  MessageSquare,
  Mic,
  SendHorizonal,
  LoaderCircle,
  ArrowUpRightSquare,
  Link as LinkIcon,
  CalendarClock,
} from 'lucide-react';
import { Card, CardContent } from '@rahat-ui/shadcn/src/components/ui/card';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { useTriggerCommunication } from '@rahat-ui/query';
import { useParams, useSearchParams } from 'next/navigation';
import { UUID } from 'crypto';
import { SessionStatus } from '@rumsan/connect/src/types';
import MessageWithToggle from './messageWithToggle';
import { useDateFormat } from 'apps/rahat-ui/src/utils/i18n/date';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';
import { Can } from 'apps/rahat-ui/src/components/can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';
import TooltipComponent from 'apps/rahat-ui/src/components/tooltip';
import TooltipWrapper from 'apps/rahat-ui/src/components/tooltip.wrapper';
import { useRouter } from 'next/navigation';
import NextLink from 'next/link';
import { SendCommunicationConfirmDialog } from '../../communications/components/send-communication-confirm-dialog';

interface BaseCommunication {
  communicationTitle?: string;
  groupId: string;
  groupType: string;
  transportId: string;
  communicationId: string;
  subject?: string;
  groupName: string;
  sessionStatus: string;
  sessionId: string;
  completedAt: string;
  startedAt?: string;
  updatedAt?: string;
  extras?: { smsCredits: number };
  isScheduled?: boolean;
  scheduledAt?: string;
  onSend?: () => void;
  onEdit?: () => void;
}

interface EmailCommunication extends BaseCommunication {
  transportName: 'EMAIL' | 'SMS';
  message: string;
}

interface IVRCommunication extends BaseCommunication {
  transportName: 'VOICE';
  message: Record<string, never>;
}

type ActivityCommunication = EmailCommunication | IVRCommunication;

interface CommunicationCardProps {
  activityCommunication: ActivityCommunication;
  linkedTriggers?: any[];
}
export function CommunicationCard({
  activityCommunication,
  linkedTriggers,
}: CommunicationCardProps) {
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');
  const formatDate = useDateFormat();
  const formatNum = useNumberFormat();
  const [isPlaying, setIsPlaying] = useState(false);
  const confirmationDialog = useBoolean();
  const router = useRouter();
  const getSessionStatusBadgeClass = (status?: string) => {
    switch (status) {
      case SessionStatus.PENDING:
        return 'text-amber-800 bg-amber-100 border border-amber-200';
      case SessionStatus.COMPLETED:
        return 'text-emerald-800 bg-emerald-100 border border-emerald-200';
      case SessionStatus.NEW:
        return 'text-sky-800 bg-sky-100 border border-sky-200';
      case SessionStatus.FAILED:
        return 'text-rose-800 bg-rose-100 border border-rose-200';
      case 'SCHEDULED':
        return 'text-blue-800 bg-blue-100 border border-blue-200';
      default:
        return 'text-slate-700 bg-slate-100 border border-slate-200';
    }
  };

  const getIcon = () => {
    switch (activityCommunication?.transportName) {
      case 'SMS':
        return <MessageSquare className="h-5 w-5 text-gray-500" />;
      case 'EMAIL':
        return <Mail className="h-5 w-5 text-gray-500" />;
      case 'VOICE':
        return <Mic className="h-5 w-5 text-gray-500" />;
      default:
        return <MessageSquare className="h-5 w-5 text-gray-500" />;
    }
  };
  const { id: projectId, activityID } = useParams();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('from');
  const [loadingButtons, setLoadingButtons] = React.useState<string[]>([]);
  const trigger = useTriggerCommunication();
  const activityId = activityID as string;

  const redirectLink = useMemo(
    () =>
      `/projects/aa/${projectId}/communication-logs/commsdetails/${
        activityCommunication?.communicationId
      }@${activityId}@${
        activityCommunication?.sessionId || ''
      }?from=activities${redirectTo ? `&backFrom=${redirectTo}` : ''}`,
    [activityCommunication, redirectTo, activityId, projectId],
  );

  const triggerCommunication = async (
    activityId: string,
    communicationId: string,
  ) => {
    setLoadingButtons((prev) => [...prev, communicationId]);
    try {
      await trigger.mutateAsync({
        projectUUID: projectId as UUID,
        activityCommunicationPayload: { communicationId, activityId },
      });
    } finally {
      setLoadingButtons((prev) => prev.filter((id) => id !== communicationId));
    }
  };

  const handleConfirmSend = async () => {
    try {
      await triggerCommunication(
        activityId,
        activityCommunication?.communicationId,
      );
      confirmationDialog.onFalse();
    } catch {
      // Error handled by query hook
    }
  };

  return (
    <Card className="mb-4 rounded-sm">
      <CardContent className="pt-4 px-4 pb-4">
        <div className="flex gap-3">
          {/* Icon */}
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 flex-shrink-0">
            {getIcon()}
          </div>

          <div className="flex-1 min-w-0">
            {/* Title */}
            <div className="flex items-center gap-2 mb-1">
              <TooltipWrapper
                tip={`${t('COMMUNICATION_TITLE')}: ${
                  activityCommunication?.communicationTitle
                }`}
              >
                <h3 className="font-medium text-gray-900 truncate w-[360px]">
                  {activityCommunication?.communicationTitle}
                </h3>
              </TooltipWrapper>

              <TooltipComponent
                Icon={ArrowUpRightSquare}
                tip={t('VIEW_COMMUNICATION_LOG')}
                handleOnClick={() => router.push(redirectLink)}
                iconStyle="text-primary"
              />
              <TooltipWrapper
                tip={`${t('COMMUNICATION_STATUS')}: ${translateValue(
                  tg,
                  activityCommunication?.sessionStatus,
                  {
                    fallback:
                      activityCommunication?.sessionStatus || tg('UNKNOWN'),
                  },
                )}`}
              >
                <Badge
                  className={`text-xs font-normal ${getSessionStatusBadgeClass(
                    activityCommunication?.sessionStatus,
                  )}`}
                >
                  {translateValue(tg, activityCommunication?.sessionStatus, {
                    fallback:
                      activityCommunication?.sessionStatus || tg('UNKNOWN'),
                  })}
                </Badge>
              </TooltipWrapper>
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-500">
              <TooltipWrapper
                tip={`${t('COMMUNICATION_CHANNEL')}: ${translateValue(
                  tg,
                  activityCommunication?.transportName,
                  {
                    fallback:
                      activityCommunication?.transportName || tg('UNKNOWN'),
                  },
                )}`}
              >
                <span>
                  {translateValue(tg, activityCommunication?.transportName, {
                    fallback:
                      activityCommunication?.transportName || tg('UNKNOWN'),
                  })}
                </span>
              </TooltipWrapper>
              <span>•</span>
              <TooltipWrapper
                tip={`${t('GROUP_TYPE')}: ${translateValue(
                  tg,
                  activityCommunication?.groupType,
                  {
                    fallback: activityCommunication?.groupType || tg('UNKNOWN'),
                  },
                )}`}
              >
                <span>
                  {translateValue(tg, activityCommunication?.groupType, {
                    fallback: activityCommunication?.groupType || tg('UNKNOWN'),
                  })}
                </span>
              </TooltipWrapper>
              <span>•</span>
              <TooltipWrapper
                tip={`${tg('GROUP_NAME')}: ${activityCommunication?.groupName}`}
              >
                <span>{activityCommunication?.groupName}</span>
              </TooltipWrapper>
              {activityCommunication?.extras && (
                <>
                  <span>•</span>
                  <TooltipWrapper
                    tip={`${
                      activityCommunication?.extras.smsCredits === 1
                        ? t('SMS_CREDIT')
                        : t('SMS_CREDITS')
                    }: ${formatNum(activityCommunication?.extras.smsCredits)}`}
                  >
                    <span>
                      {formatNum(activityCommunication?.extras.smsCredits)}{' '}
                      {activityCommunication?.extras.smsCredits === 1
                        ? t('SMS_CREDIT')
                        : t('SMS_CREDITS')}
                    </span>
                  </TooltipWrapper>
                </>
              )}
            </div>
          </div>

          {/* Send Button */}
          {activityCommunication?.sessionStatus === SessionStatus.NEW &&
            !activityCommunication?.isScheduled && (
              <Can action={ACTIONS.UPDATE} subject={SUBJECTS.ACTIVITY}>
                <TooltipWrapper tip={t('SEND_COMMUNICATION')}>
                  <Button
                    className="h-10 w-10 rounded-full p-0 flex-shrink-0"
                    variant="outline"
                    onClick={confirmationDialog.onTrue}
                    type="button"
                  >
                    {loadingButtons.includes(
                      activityCommunication?.communicationId,
                    ) ? (
                      <LoaderCircle size={20} className="animate-spin" />
                    ) : (
                      <SendHorizonal size={18} strokeWidth={1.5} />
                    )}
                  </Button>
                </TooltipWrapper>
              </Can>
            )}
        </div>

        {linkedTriggers && linkedTriggers.length > 0 && (
          <div className="flex items-start gap-2 mb-1 mt-1">
            <LinkIcon className="w-3.5 h-3.5 mt-0.5 text-blue-500 flex-shrink-0" />
            <div className="flex flex-wrap gap-1">
              {linkedTriggers.map((cb: any) => (
                <TooltipWrapper
                  key={cb.trigger.uuid}
                  tip={`${t('TRIGGER')}: ${cb.trigger.title}`}
                >
                  <NextLink
                    href={`/projects/aa/${projectId}/trigger-statements/${cb.trigger.uuid}`}
                    className="bg-blue-100 text-blue-700 text-xs font-normal px-2 py-0.5 rounded-sm hover:bg-blue-200"
                  >
                    {cb.trigger.title?.length > 15
                      ? `${cb.trigger.title.substring(0, 15)}...`
                      : cb.trigger.title}
                  </NextLink>
                </TooltipWrapper>
              ))}
            </div>
          </div>
        )}

        {/* Subject for Email */}
        {activityCommunication?.subject && (
          <TooltipWrapper
            tip={`${t('COMMUNICATION_SUBJECT')}: ${
              activityCommunication?.subject
            }`}
          >
            <h4 className="font-medium text-sm mt-3 break-words">
              {activityCommunication?.subject}
            </h4>
          </TooltipWrapper>
        )}

        {(activityCommunication?.transportName === 'EMAIL' ||
          activityCommunication?.transportName === 'SMS') && (
          <TooltipWrapper
            tip={`${t(
              'COMMUNICATION_MESSAGE',
            )}: ${activityCommunication?.message?.substring(0, 50)}${
              activityCommunication?.message?.length > 50 ? '...' : ''
            }`}
          >
            <div className="mt-2 overflow-hidden break-words">
              <MessageWithToggle
                message={activityCommunication?.message ?? ''}
              />
            </div>
          </TooltipWrapper>
        )}

        {/* Voice Content */}
        {activityCommunication?.transportName === 'VOICE' &&
          Object.keys(activityCommunication?.message || {}).length !== 0 && (
            <TooltipWrapper
              tip={`${t('VOICE_FILE')}: ${
                activityCommunication?.message?.fileName
              }`}
            >
              <div className="bg-gray-50 p-3 rounded-sm mt-3">
                <p className="text-center mb-2 text-sm font-medium">
                  {activityCommunication?.message?.fileName}
                </p>
                <audio
                  src={activityCommunication?.message?.mediaURL}
                  controls
                  className="w-full h-10"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                />
              </div>
            </TooltipWrapper>
          )}

        {/* Timestamps */}
        <div className="mt-3 space-y-1">
          {activityCommunication?.startedAt && (
            <TooltipWrapper
              tip={`${t('STARTED_AT')}: ${formatDate(
                activityCommunication.startedAt,
              )}`}
            >
              <p className="text-sm text-gray-500">
                {t('STARTED_AT')}: {formatDate(activityCommunication.startedAt)}
              </p>
            </TooltipWrapper>
          )}
          {activityCommunication?.sessionStatus === 'COMPLETED' &&
            activityCommunication?.completedAt && (
              <TooltipWrapper
                tip={`${t('COMPLETED_AT')}: ${formatDate(
                  activityCommunication.completedAt,
                )}`}
              >
                <p className="text-sm text-gray-500">
                  {t('COMPLETED_AT')}:{' '}
                  {formatDate(activityCommunication.completedAt)}
                </p>
              </TooltipWrapper>
            )}
          {(activityCommunication?.isScheduled ||
            activityCommunication?.scheduledAt) && (
            <TooltipWrapper
              tip={`${t('SCHEDULED_FOR')}: ${formatDate(
                activityCommunication.scheduledAt,
                'MMM d, yyyy, h:mm a',
              )}`}
            >
              <p className="text-sm text-gray-500 flex items-center gap-1">
                <CalendarClock className="h-3.5 w-3.5 text-primary" />
                {t('SCHEDULED_FOR')}:{' '}
                {formatDate(
                  activityCommunication.scheduledAt,
                  'MMM d, yyyy, h:mm a',
                )}
              </p>
            </TooltipWrapper>
          )}
          {activityCommunication?.sessionStatus !== 'COMPLETED' &&
            activityCommunication?.updatedAt && (
              <TooltipWrapper
                tip={`${t('UPDATED_AT')}: ${formatDate(
                  activityCommunication.updatedAt,
                )}`}
              >
                <p className="text-sm text-gray-500">
                  {t('UPDATED_AT')}:{' '}
                  {formatDate(activityCommunication.updatedAt)}
                </p>
              </TooltipWrapper>
            )}
        </div>
      </CardContent>

      <SendCommunicationConfirmDialog
        isOpen={confirmationDialog.value}
        onClose={confirmationDialog.onFalse}
        onConfirm={handleConfirmSend}
        isPending={loadingButtons.includes(
          activityCommunication?.communicationId,
        )}
        title={activityCommunication?.communicationTitle}
        channel={translateValue(tg, activityCommunication?.transportName, {
          fallback: activityCommunication?.transportName,
        })}
        groupName={activityCommunication?.groupName}
        credits={activityCommunication?.extras?.smsCredits}
      />
    </Card>
  );
}
