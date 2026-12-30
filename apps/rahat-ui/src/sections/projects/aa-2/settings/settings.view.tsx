'use client';

import { useTranslations } from 'next-intl';
import PayoutTypeConfigEditor from './friendly/payout-type-config.editor';
import ProjectNavConfigEditor from './friendly/project-nav-config.editor';
import DisbursementMethodsEditor from './friendly/disbursement-methods.editor';
import FundManagementTabConfigEditor from './friendly/fundmanagement-tab-config.editor';
import ForecastTabConfigEditor from './friendly/forecast-tab-config.editor';
import TriggerTabConfigEditor from './friendly/trigger-tab-config.editor';
import DashboardTabConfigEditor from './friendly/dashboard-tab-config';
import SettingsEditorsView, { SettingsEditor } from './settings.editors.view';

const EDITORS: SettingsEditor[] = [
  ProjectNavConfigEditor,
  ForecastTabConfigEditor,
  TriggerTabConfigEditor,
  DisbursementMethodsEditor,
  FundManagementTabConfigEditor,
  PayoutTypeConfigEditor,
  DashboardTabConfigEditor,
];

export default function AASettingsView() {
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');

  return (
    <SettingsEditorsView
      title={tg('SETTINGS')}
      description={t('MANAGE_PROJECT_SETTINGS')}
      editors={EDITORS}
    />
  );
}
