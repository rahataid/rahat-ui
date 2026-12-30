import { useTranslations } from 'next-intl';
import {
  Back,
  Heading,
  IconLabelBtn,
  NoResult,
} from 'apps/rahat-ui/src/common';
import { UUID } from 'crypto';
import { Link, Pencil, RefreshCcw, Trash } from 'lucide-react';
import TooltipWrapper from 'apps/rahat-ui/src/components/tooltip.wrapper';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DocumentList } from '../components/documentCard';
import CommunicationList from './activity.communication.list.card';
import ActivityDetailCards from './activity.detail.cards';
import { useDeleteActivities, useSingleActivity } from '@rahat-ui/query';
import React from 'react';
import { DialogComponent } from './dialog.reuse';
import { Can } from 'apps/rahat-ui/src/components/can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';
import Loader from 'apps/community-tool-ui/src/components/Loader';

export default function ActivitiesDetailView() {
  const t = useTranslations('AA_PROJECT');
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as UUID;
  const activityId = params.activityID as UUID;
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('from');

  const {
    data: activityDetail,
    isLoading,
    error,
  } = useSingleActivity(projectId, activityId);
  const activitiesListPath = redirectTo
    ? `/projects/aa/${projectId}/activities/list/${redirectTo}`
    : `/projects/aa/${projectId}/activities`;

  // Set when arriving from another screen (e.g. a trigger) so Back returns there.
  // Step back through history so the origin's own Back keeps working; fall back
  // to the URL when there is no history (e.g. opened in a new tab).
  const returnTo = searchParams.get('returnTo');
  const hasReturnTo = !!returnTo?.startsWith(`/projects/aa/${projectId}/`);
  const handleBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(returnTo as string);
  };
  const backProps = hasReturnTo
    ? { onBack: handleBack }
    : { path: activitiesListPath };

  const redirectUpdatePath = redirectTo
    ? `/projects/aa/${projectId}/activities/${activityId}/edit?${
        redirectTo ? `&backFrom=${redirectTo}` : ''
      }`
    : `/projects/aa/${projectId}/activities/${activityId}/edit`;

  const deleteActivity = useDeleteActivities();

  const removeActivity = async () => {
    try {
      await deleteActivity.mutateAsync({
        projectUUID: projectId,
        activityPayload: {
          uuid: activityId,
        },
      });
      router.push(activitiesListPath);
    } catch (error) {
      console.error('Error::', error);
    }
  };

  if (isLoading) {
    return (
      <div className="h-full p-4">
        <Back {...backProps} />
        <div className="h-full flex justify-center items-center">
          <Loader />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full p-4">
        <Back {...backProps} />
        <NoResult
          className="h-full flex justify-center items-center"
          message={t('ERROR_LOADING_ACTIVITY_DETAILS')}
        />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-65px)] p-4">
      <div className="flex gap-2 justify-between">
        <div className="flex flex-col gap-2">
          <Back {...backProps} />
          <Heading
            title={t('ACTIVITY_DETAILS')}
            description={t('DETAILED_VIEW_OF_SELECTED_ACTIVITY')}
            titleStyle="text-xl sm:text-4xl "
          />
        </div>
        {activityDetail && (
          <div className="flex flex-col gap-2 lg:flex-row items-center justify-center">
            <div className="flex space-x-2">
              <Can action={ACTIONS.DELETE} subject={SUBJECTS.ACTIVITY}>
                <TooltipWrapper tip={t('DELETE_ACTIVITY')}>
                  <DialogComponent
                    buttonIcon={Trash}
                    buttonText={t('DELETE')}
                    dialogTitle={t('DELETE_ACTIVITY')}
                    dialogDescription={t('DELETE_ACTIVITY_CONFIRM')}
                    dialogWarning={
                      activityDetail?.triggersCallback?.length > 0
                        ? t('DELETE_ACTIVITY_LINKED_WARNING', {
                            count: activityDetail.triggersCallback.length,
                          })
                        : undefined
                    }
                    confirmButtonText={t('REMOVE')}
                    handleClick={() => removeActivity()}
                    buttonClassName="rounded-sm w-full text-red-500 border-red-500 sm"
                    confirmButtonClassName="rounded-sm w-full bg-red-500"
                    variant="outline"
                  />
                </TooltipWrapper>
              </Can>

              <Can action={ACTIONS.UPDATE} subject={SUBJECTS.ACTIVITY}>
                <TooltipWrapper tip={t('EDIT_ACTIVITY')}>
                  <DialogComponent
                    buttonIcon={Pencil}
                    buttonText={t('EDIT')}
                    dialogTitle={t('EDIT_ACTIVITY')}
                    dialogDescription={t('EDIT_ACTIVITY_CONFIRM')}
                    confirmButtonText={t('EDIT')}
                    handleClick={() => router.push(redirectUpdatePath)}
                    buttonClassName="rounded-sm w-full"
                    confirmButtonClassName="rounded-sm w-full bg-primary"
                    variant="outline"
                  />
                </TooltipWrapper>
              </Can>
            </div>
            {/* Manage Linked Triggers: create or update on Activity (manage also passes) */}
            <Can
              action={[ACTIONS.CREATE, ACTIONS.UPDATE]}
              subject={SUBJECTS.ACTIVITY}
            >
              {activityDetail?.triggersCallback?.length > 0 && (
                <TooltipWrapper tip={t('MANAGE_LINKED_TRIGGERS')}>
                  <IconLabelBtn
                    variant="outline"
                    Icon={Link}
                    handleClick={() =>
                      router.push(
                        `/projects/aa/${projectId}/trigger-callbacks/manage?activityId=${activityDetail?.uuid}`,
                      )
                    }
                    name={t('MANAGE_LINKED_TRIGGERS')}
                    className="rounded-sm w-full "
                  />
                </TooltipWrapper>
              )}
            </Can>
            {/* Link Trigger needs create on Activity (manage also passes) */}
            <Can action={ACTIONS.CREATE} subject={SUBJECTS.ACTIVITY}>
              {!(activityDetail?.triggersCallback?.length > 0) && (
                <TooltipWrapper tip={t('LINK_TRIGGER')}>
                  <IconLabelBtn
                    variant="outline"
                    Icon={Link}
                    handleClick={() =>
                      router.push(
                        `/projects/aa/${projectId}/trigger-callbacks/add?activityId=${activityDetail?.uuid}`,
                      )
                    }
                    name={t('LINK_TRIGGER')}
                    className="rounded-sm w-full "
                  />
                </TooltipWrapper>
              )}
            </Can>
            <Can action={ACTIONS.UPDATE} subject={SUBJECTS.ACTIVITY}>
              <TooltipWrapper tip={t('UPDATE_ACTIVITY_STATUS')}>
                <IconLabelBtn
                  Icon={RefreshCcw}
                  handleClick={() =>
                    router.push(
                      `/projects/aa/${projectId}/activities/${activityId}/update-status?from=detailPage${
                        redirectTo ? `&backFrom=${redirectTo}` : ''
                      }`,
                    )
                  }
                  name={t('UPDATE_STATUS')}
                  className="rounded-sm w-full "
                />
              </TooltipWrapper>
            </Can>
          </div>
        )}
      </div>
      {activityDetail ? (
        <div className="grid lg:grid-cols-2 gap-3 w-full">
          <div className="flex flex-col gap-2 w-full">
            <ActivityDetailCards
              activityDetail={activityDetail}
              loading={isLoading}
            />
            <DocumentList
              documents={activityDetail?.activityDocuments}
              loading={isLoading}
            />
          </div>
          <CommunicationList
            activityCommunication={activityDetail?.activityCommunication}
            triggersCallback={activityDetail?.triggersCallback}
            loading={isLoading}
          />
        </div>
      ) : (
        <NoResult />
      )}
    </div>
  );
}
