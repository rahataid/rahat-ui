'use client';

import { useTranslations } from 'next-intl';
import { ComponentType, MutableRefObject, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { UUID } from 'crypto';
import { Save } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  SettingNameValue,
  useAAProjectSettingsUpdateValues,
} from '@rahat-ui/query';
import { IconLabelBtn } from 'apps/rahat-ui/src/common';
import { Can } from 'apps/rahat-ui/src/components/can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@rahat-ui/shadcn/src/components/ui/alert-dialog';

type SubmitFn = () => SettingNameValue | null;
type SubmitRef = MutableRefObject<SubmitFn | null>;

export type SettingsEditor = ComponentType<{ submitRef?: SubmitRef }>;

type IProps = {
  title: string;
  description: string;
  // Keep this list outside the component, so each editor keeps its own ref.
  editors: SettingsEditor[];
};

export default function SettingsEditorsView({
  title,
  description,
  editors,
}: IProps) {
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');
  const { id } = useParams();
  const projectUUID = id as UUID;

  const updateSettings = useAAProjectSettingsUpdateValues();

  const submitRefs = useRef<SubmitRef[]>(
    editors.map(() => ({ current: null })),
  );

  const [pendingSettings, setPendingSettings] = useState<
    SettingNameValue[] | null
  >(null);

  const handleUpdateClick = () => {
    let settings: SettingNameValue[];
    try {
      settings = submitRefs.current
        .map((ref) => ref.current?.())
        .filter((setting): setting is SettingNameValue => Boolean(setting));
    } catch (error) {
      toast.error((error as Error).message);
      return;
    }

    if (!settings.length) return;

    setPendingSettings(settings);
  };

  const handleConfirmUpdate = () => {
    if (!pendingSettings) return;
    updateSettings.mutate(
      { projectUUID, settings: pendingSettings },
      { onSuccess: () => setPendingSettings(null) },
    );
  };

  return (
    <div>
      <div className="pb-3 flex justify-between items-center space-x-4">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Can action={ACTIONS.UPDATE} subject={SUBJECTS.SETTINGS}>
          <IconLabelBtn
            Icon={Save}
            handleClick={handleUpdateClick}
            name={
              updateSettings.isPending ? t('UPDATING') : t('UPDATE_SETTING')
            }
            className="px-3 py-2"
            disabled={updateSettings.isPending}
          />
        </Can>
      </div>
      <div className="space-y-4">
        {editors.map((Editor, index) => (
          <Editor key={index} submitRef={submitRefs.current[index]} />
        ))}
      </div>

      <AlertDialog
        open={!!pendingSettings}
        onOpenChange={(open) => !open && setPendingSettings(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('UPDATE_SETTINGS_QUESTION')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('ARE_YOU_SURE_YOU_WANT_TO_UPDATE_PROJECT_SETTINGS')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tg('CANCEL')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmUpdate}
              disabled={updateSettings.isPending}
            >
              {updateSettings.isPending ? t('UPDATING') : tg('CONFIRM')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
