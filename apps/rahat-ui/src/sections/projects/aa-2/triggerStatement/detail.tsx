import Link from 'next/link';
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from 'next/navigation';
import { UUID } from 'crypto';

import {
  PROJECT_SETTINGS_KEYS,
  useDeleteTriggerStatement,
  useProjectInfo,
  useProjectSettingsStore,
  useProjectStore,
  useSingleTriggerStatement,
} from '@rahat-ui/query';

import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';

import {
  Back,
  DeleteButton,
  EditButton,
  Heading,
  TableLoader,
} from 'apps/rahat-ui/src/common';

import {
  ActivateTriggerDialog,
  DocumentsSection,
  ForecastDataSection,
} from './components';
import { useDateFormat } from 'apps/rahat-ui/src/utils/i18n/date';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { getExplorerUrl } from 'apps/rahat-ui/src/utils';
import { AlertCircleIcon, Link as LinkIcon } from 'lucide-react';
import TooltipWrapper from 'apps/rahat-ui/src/components/tooltip.wrapper';
import { getStationTitle } from 'apps/rahat-ui/src/utils/getStationTitle';
import { TruncatedCell } from '../stakeholders/component/TruncatedCell';
import { useTranslations } from 'next-intl';
import { Can } from 'apps/rahat-ui/src/components/can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';
import { getManualSources } from './utils';

export default function TriggerStatementDetail() {
  const formatDate = useDateFormat();
  const formatNum = useNumberFormat();
  const t = useTranslations('AA_PROJECT');
  const router = useRouter();
  const params = useParams();

  const id = params?.id as UUID;
  const triggerID = Number(params?.triggerID);
  const searchparams = useSearchParams();
  const pathname = usePathname();
  const type = searchparams?.get('type');
  const version = searchparams.get('version') === 'true' ? true : false;
  const triggerIdKey = version
    ? triggerID
    : window.location.href.split('/').slice(-1)[0];

  const {
    data: trigger,
    isLoading,
    error,
  } = useSingleTriggerStatement(id, triggerIdKey, version);
  const project = useProjectStore((p) => p.singleProject);
  const { settings } = useProjectSettingsStore((s) => ({
    settings: s.settings,
  }));
  const { data: projectInfo, isLoading: isProjectInfoLoading } = useProjectInfo(
    id as UUID,
  );

  const stationHeading = getStationTitle(
    projectInfo?.value?.project_type || '',
    t,
  );

  const phase = trigger?.phase?.name;
  const source = trigger?.source;
  const manualSources = getManualSources(trigger);
  const txnUrl = getExplorerUrl({
    chainSettings: settings?.[id]?.[PROJECT_SETTINGS_KEYS.CHAIN_SETTINGS],
    target: 'tx',
    value: trigger?.transactionHash,
  });
  const removeTrigger = useDeleteTriggerStatement();

  const isEditDeleteDisabled = trigger?.isTriggered || trigger?.phase?.isActive;

  const getEditDeleteTip = () => {
    if (trigger?.isTriggered) {
      return t('CANNOT_MODIFY_TRIGGERED_TRIGGER');
    }
    if (trigger?.phase?.isActive) {
      return t('CANNOT_MODIFY_TRIGGER_ACTIVE_PHASE');
    }
    return '';
  };

  const versionType = type as string | undefined;

  const handleDelete = async () => {
    await removeTrigger.mutateAsync({
      projectUUID: id,
      triggerStatementPayload: { uuid: triggerIdKey as string },
    });
    router.push(
      `/projects/aa/${id}/trigger-statements/phase/${trigger?.phaseId}`,
    );
  };

  if (isLoading || isProjectInfoLoading) {
    return <TableLoader />;
  }

  if (error || !trigger) {
    return (
      <div className="p-4 w-full h-full">
        <Back path={`/projects/aa/${id}/trigger-statements`} />
        <div className="text-gray-400 flex justify-center items-center h-full w-full flex-col gap-3">
          <AlertCircleIcon size={70} />
          <p className="text-xl">{t('TRIGGER_DETAILS_NOT_AVAILABLE')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <Back />
      <div className="flex justify-between items-center mb-4">
        <Heading
          title={t('TRIGGER_DETAILS')}
          description={t('DETAILED_VIEW_OF_THE_SELECTED_TRIGGER')}
          status={
            versionType
              ? `V${versionType}`
              : trigger?.isTriggered && t('TRIGGERED')
          }
          badgeClassName={`${
            versionType
              ? ''
              : trigger?.isTriggered
              ? 'text-red-500 bg-red-100'
              : 'text-green-500 bg-green-100'
          } text-xs`}
        />
        <div className="flex space-x-2">
          <Can action={ACTIONS.DELETE} subject={SUBJECTS.TRIGGER}>
            <TooltipWrapper
              tip={isEditDeleteDisabled ? getEditDeleteTip() : ''}
              disable={!isEditDeleteDisabled}
            >
              <DeleteButton
                className={`rounded flex gap-1 items-center text-sm font-medium ${
                  version && 'hidden'
                }`}
                name={t('TRIGGER')}
                label={t('DELETE')}
                handleContinueClick={handleDelete}
                disabled={isEditDeleteDisabled}
                warning={
                  trigger?.callbacks?.length > 0
                    ? t('DELETE_TRIGGER_LINKED_WARNING', {
                        count: trigger.callbacks.length,
                      })
                    : undefined
                }
              />
            </TooltipWrapper>
          </Can>
          <Can action={ACTIONS.UPDATE} subject={SUBJECTS.TRIGGER}>
            {/* Locked triggers stay editable after a warning */}
            <EditButton
              className={`rounded flex gap-1 items-center text-sm font-medium ${
                version && 'hidden'
              }`}
              label={t('EDIT')}
              {...(isEditDeleteDisabled && {
                title: t('UPDATE_LOCKED_TRIGGER_TITLE'),
                description: trigger?.isTriggered
                  ? t('UPDATE_TRIGGERED_TRIGGER_CONFIRM')
                  : t('UPDATE_ACTIVE_PHASE_TRIGGER_CONFIRM'),
                actionLabel: t('UPDATE'),
                destructive: true,
              })}
              onFallback={() =>
                router.push(
                  `/projects/aa/${id}/trigger-statements/${triggerIdKey}/edit`,
                )
              }
            />
          </Can>
          <Can action={ACTIONS.ACTIVATE} subject={SUBJECTS.TRIGGER}>
            {source === 'MANUAL' && !trigger?.isTriggered && (
              <ActivateTriggerDialog
                projectId={id}
                triggerId={triggerIdKey as string}
                version={version}
                notes={trigger?.notes}
                isPhaseActive={trigger?.phase?.isActive}
              />
            )}
          </Can>
          {/* Manage Linked Activities: create or update on Trigger (manage also passes) */}
          <Can
            action={[ACTIONS.CREATE, ACTIONS.UPDATE]}
            subject={SUBJECTS.TRIGGER}
          >
            {!version && trigger?.callbacks?.length > 0 && (
              <Button
                variant="outline"
                className="rounded flex gap-1 items-center text-sm font-medium"
                onClick={() =>
                  router.push(
                    `/projects/aa/${id}/trigger-callbacks/manage-activities?triggerId=${trigger?.uuid}`,
                  )
                }
              >
                <LinkIcon className="w-4 h-4" />
                {t('MANAGE_LINKED_ACTIVITIES')}
              </Button>
            )}
          </Can>
          {/* Linking activities creates trigger callbacks (create · Trigger; manage also passes) */}
          <Can action={ACTIONS.CREATE} subject={SUBJECTS.TRIGGER}>
            {!version && !(trigger?.callbacks?.length > 0) && (
              <Button
                variant="outline"
                className="rounded flex gap-1 items-center text-sm font-medium"
                onClick={() =>
                  router.push(
                    `/projects/aa/${id}/trigger-callbacks/add?triggerId=${trigger?.uuid}`,
                  )
                }
              >
                <LinkIcon className="w-4 h-4" />
                {t('LINK_ACTIVITY')}
              </Button>
            )}
          </Can>
        </div>
      </div>
      <div
        className={`grid ${
          source !== 'MANUAL' ? 'grid-cols-2' : 'grid-cols-1'
        } gap-4`}
      >
        <div className="p-4 border rounded-sm shadow min-w-0 [overflow-wrap:anywhere]">
          <Heading
            title={trigger?.title}
            titleStyle="text-lg/7"
            description={trigger?.description}
          />
          {trigger?.activities?.length > 0 && (
            <div className="flex items-start text-gray-500 text-sm mt-2 gap-2">
              <LinkIcon className="w-4 h-4 mr-1 ml-1 flex-shrink-0 mt-0.5" />
              <div className="flex flex-wrap gap-2">
                {trigger.activities.map((activity: any) => (
                  <TooltipWrapper
                    key={activity.uuid}
                    tip={`${t('ACTIVITY')}: ${activity.title}`}
                  >
                    <Link
                      href={`/projects/aa/${id}/activities/${
                        activity.uuid
                      }?returnTo=${encodeURIComponent(
                        `${pathname}${
                          searchparams?.toString()
                            ? `?${searchparams.toString()}`
                            : ''
                        }`,
                      )}`}
                      className="bg-blue-100 text-blue-700 text-xs font-normal px-2 py-1 rounded-sm hover:bg-blue-200"
                    >
                      {activity.title?.length > 30
                        ? `${activity.title.substring(0, 30)}...`
                        : activity.title}
                    </Link>
                  </TooltipWrapper>
                ))}
              </div>
            </div>
          )}
          {source === 'MANUAL' && manualSources.length > 0 && (
            <div className="flex items-start gap-2 mt-2 text-sm text-gray-500">
              <span className="flex-shrink-0 mt-0.5">
                {t('MANUAL_SOURCES_LABEL')}:
              </span>
              <div className="flex flex-wrap gap-2">
                {manualSources.map((item, index) => (
                  <span
                    key={`${item}-${index}`}
                    className="bg-blue-100 text-blue-700 text-xs font-normal px-2 py-1 rounded-sm"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div
            className={`grid ${
              trigger?.isTriggered ? 'grid-cols-8' : 'grid-cols-6'
            } text-sm/4 text-muted-foreground mt-6`}
          >
            <div>
              <p className="mb-1">{stationHeading}</p>
              <p>{trigger?.phase?.source?.riverBasin || 'N/A'}</p>
            </div>
            <div>
              <p className="mb-1">{t('PHASE')}</p>
              <Badge
                className={`${
                  trigger?.phase?.name === 'READINESS'
                    ? 'text-yellow-500 bg-yellow-100'
                    : 'text-red-500 bg-red-100'
                } text-xs`}
              >
                {trigger?.phase?.name || 'N/A'}
              </Badge>
            </div>
            <div>
              <p className="mb-1">{t('TRIGGER_TYPE')}</p>
              <Badge>
                {source === 'MANUAL' ? t('MANUAL') : t('AUTOMATED')}
              </Badge>
            </div>
            <div>
              <p className="mb-1">{t('TYPE')}</p>
              <Badge>
                {trigger?.isMandatory ? t('MANDATORY') : t('OPTIONAL')}
              </Badge>
            </div>

            {trigger?.transactionHash && (
              <div className="flex-1 min-w-0">
                <p className="mb-1">{t('TXHASH')}</p>
                <Link
                  href={txnUrl || '#'}
                  target="_blank"
                  className="block overflow-hidden text-ellipsis whitespace-nowrap text-blue-500 hover:underline"
                >
                  <TruncatedCell
                    text={trigger.transactionHash || 'N/A'}
                    maxLength={10}
                  />
                </Link>
              </div>
            )}
            {trigger?.createdBy && (
              <div>
                <p className="mb-1">{t('CREATED_BY')}</p>
                <p>{trigger?.createdBy}</p>
              </div>
            )}
            {trigger?.isTriggered && (
              <div>
                <p className="mb-1">{t('TRIGGERED_AT')}</p>
                <p>{formatDate(trigger?.triggeredAt)}</p>
              </div>
            )}
            {trigger?.triggeredBy && (
              <div>
                <p className="mb-1">{t('TRIGGERED_BY')}</p>
                <p>{trigger?.triggeredBy}</p>
              </div>
            )}
            {trigger?.leadTime && (
              <p className="text-muted-foreground text-sm/4">
                {t('LEAD_TIME')} :{' '}
                {trigger.leadTime
                  .replace(/\s*(hours|days)\s*/i, '')
                  .trim()
                  .split('-')
                  .map((part: string) => formatNum(parseFloat(part) || 0))
                  .join('-')}{' '}
                {/hours/i.test(trigger.leadTime) ? t('HOURS') : t('DAYS')}
              </p>
            )}
          </div>
        </div>
        {source !== 'MANUAL' &&
          Object.keys(trigger?.triggerStatement || {})?.length && (
            <ForecastDataSection
              phase={phase}
              source={source}
              triggerStatement={trigger?.triggerStatement}
            />
          )}
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4">
        {source === 'MANUAL' && trigger?.triggerDocuments?.length > 0 && (
          <DocumentsSection
            triggerDocuments={trigger?.triggerDocuments}
            date={trigger?.updatedAt}
          />
        )}

        {trigger?.notes && (
          <div className="p-4 border rounded-sm shadow">
            <Heading
              title={t('TRIGGER_NOTES')}
              titleStyle="text-lg/7"
              description=""
            />
            <div className="bg-gray-100 rounded-sm p-4">
              <p className="text-sm/4 mb-1">{trigger?.notes}</p>
              <p className="text-gray-500 text-sm/4">
                {formatDate(trigger?.updatedAt)}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
