import { useTranslations } from 'next-intl';
import {
  FolderCog,
  GitBranch,
  Globe,
  HeartPulse,
  KeyRound,
  Settings,
} from 'lucide-react';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';
import { NavItem } from './nav-items.types';

export const useSettingFieldDefinitionNavItems = (): NavItem[] => {
  const t = useTranslations('SETTINGS_NAVIGATION');
  const g = useTranslations('GLOBAL');

  return [
    { title: g('SETTINGS'), path: '/settings', Icon: Settings },
    { title: t('AUTH_APPS'), path: '/auth-apps', Icon: KeyRound },
    { title: t('PROJECT_INFO'), path: '/project-info', Icon: FolderCog },
    { title: t('SITE_INFO'), path: '/site-info', Icon: Globe },
    { title: t('VERSION'), path: '/version', Icon: GitBranch },
    { title: t('HEALTH'), path: '/health', Icon: HeartPulse },
  ].map((item) => ({
    ...item,
    action: ACTIONS.READ,
    subject: SUBJECTS.SETTINGS,
  }));
};
