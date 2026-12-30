'use client';

import { useTranslations } from 'next-intl';
import ApprovalFlowEditor from './friendly/approval-flow.editor';
import BeneficiaryPiiConfigEditor from './friendly/beneficiary-pii-config.editor';
import SettingsEditorsView, { SettingsEditor } from './settings.editors.view';

const EDITORS: SettingsEditor[] = [
  ApprovalFlowEditor,
  BeneficiaryPiiConfigEditor,
];

export default function AAAdditionalSettingsView() {
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');

  return (
    <SettingsEditorsView
      title={tg('ADDITIONAL_SETTING')}
      description={t('MANAGE_PROJECT_SETTINGS')}
      editors={EDITORS}
    />
  );
}
