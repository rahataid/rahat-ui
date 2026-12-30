'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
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
import PayoutTypeConfigEditor from './friendly/payout-type-config.editor';
import ProjectNavConfigEditor from './friendly/project-nav-config.editor';
import DisbursementMethodsEditor from './friendly/disbursement-methods.editor';
import FundManagementTabConfigEditor from './friendly/fundmanagement-tab-config.editor';
import ForecastTabConfigEditor from './friendly/forecast-tab-config.editor';
import TriggerTabConfigEditor from './friendly/trigger-tab-config.editor';
import DashboardTabConfigEditor from './friendly/dashboard-tab-config';
import ApprovalFlowEditor from './friendly/approval-flow.editor';
import BeneficiaryPiiConfigEditor from './friendly/beneficiary-pii-config.editor';
import AllocationFormulaEditor from './friendly/allocation-formula.editor';

type SubmitFn = () => SettingNameValue | null;
type SubmitRef = React.MutableRefObject<SubmitFn | null>;

export default function AASettingsView() {
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');
  const { id } = useParams();
  const projectUUID = id as UUID;

  const updateSettings = useAAProjectSettingsUpdateValues();

  const payoutSubmitRef = useRef<SubmitFn | null>(null);
  const navSubmitRef = useRef<SubmitFn | null>(null);
  const disbursementSubmitRef = useRef<SubmitFn | null>(null);
  const fundManagementSubmitRef = useRef<SubmitFn | null>(null);
  const forecastSubmitRef = useRef<SubmitFn | null>(null);
  const triggerTabSubmitRef = useRef<SubmitFn | null>(null);
  const dashboardSubmitRef = useRef<SubmitFn | null>(null);
  const approvalFlowSubmitRef = useRef<SubmitFn | null>(null);
  const beneficiaryPiiSubmitRef = useRef<SubmitFn | null>(null);
  const allocationFormulaSubmitRef = useRef<SubmitFn | null>(null);

  const submitRefs: SubmitRef[] = [
    payoutSubmitRef,
    navSubmitRef,
    disbursementSubmitRef,
    fundManagementSubmitRef,
    forecastSubmitRef,
    triggerTabSubmitRef,
    dashboardSubmitRef,
    approvalFlowSubmitRef,
    beneficiaryPiiSubmitRef,
    allocationFormulaSubmitRef,
  ];

  const [pendingSettings, setPendingSettings] = useState<
    SettingNameValue[] | null
  >(null);

  const handleUpdateClick = () => {
    let settings: SettingNameValue[];
    try {
      settings = submitRefs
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
          <h2 className="text-lg font-semibold">{tg('SETTINGS')}</h2>
          <p className="text-xs text-muted-foreground">
            {t('MANAGE_PROJECT_SETTINGS')}
          </p>
        </div>
        <Can action={ACTIONS.UPDATE} subject={SUBJECTS.SETTINGS}>
          <IconLabelBtn
            Icon={Save}
            handleClick={handleUpdateClick}
            name={updateSettings.isPending ? t('UPDATING') : t('UPDATE_SETTING')}
            className="px-3 py-2"
            disabled={updateSettings.isPending}
          />
        </Can>
      </div>
      <div className="space-y-4">
        <ProjectNavConfigEditor submitRef={navSubmitRef} />
        <ForecastTabConfigEditor submitRef={forecastSubmitRef} />
        <TriggerTabConfigEditor submitRef={triggerTabSubmitRef} />
        <DisbursementMethodsEditor submitRef={disbursementSubmitRef} />
        <FundManagementTabConfigEditor submitRef={fundManagementSubmitRef} />
        <AllocationFormulaEditor submitRef={allocationFormulaSubmitRef} />
        <PayoutTypeConfigEditor submitRef={payoutSubmitRef} />
        <DashboardTabConfigEditor submitRef={dashboardSubmitRef} />
        <ApprovalFlowEditor submitRef={approvalFlowSubmitRef} />
        <BeneficiaryPiiConfigEditor submitRef={beneficiaryPiiSubmitRef} />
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
