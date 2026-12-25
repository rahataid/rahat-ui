import { useSettingsStore } from '@rahat-ui/query';
import * as li from 'lucide-react';
import { useMemo } from 'react';
import {
  defaultNavigations,
  defaultSubNavigations,
  paths,
} from '../routes/paths';
import { ACTIONS, SUBJECTS } from '../constants/ability.constants';
import { useUserGlobalAbilities } from '../hooks/useUserGlobalAbilities';

interface NavItem {
  title: string;
  path: string;
  icon: keyof typeof li;
}

/** Core nav items shown only when the user has `view` on this subject */
const NAV_SUBJECTS: Record<string, string> = {
  [paths.dashboard.beneficiary.root]: SUBJECTS.BENEFICIARY,
  [paths.dashboard.vendor]: SUBJECTS.VENDOR_PLATFORM,
  [paths.user.root]: SUBJECTS.USER,
};

function sanitizeNavData(data: any) {
  return data?.map((item: any) => {
    return {
      title: item.TITLE,
      path: item.PATH,
    };
  });
}

export function useNavData() {
  const navSettings = useSettingsStore((state) => state.navSettings);
  const navData = sanitizeNavData(navSettings?.DATA);
  const navSubData = sanitizeNavData(navSettings?.SUBDATA);

  const { ability, isLoading } = useUserGlobalAbilities();

  // Items without a core subject are always shown; core items need `view`
  // (hidden while abilities are loading, so they don't flash in and out)
  const canSee = (item: { path: string }) => {
    const subject = NAV_SUBJECTS[item.path];
    if (!subject) return true;
    return !isLoading && ability.can(ACTIONS.VIEW, subject);
  };

  const data: NavItem[] = useMemo(() => {
    const navDataSet = new Set((navData as NavItem[]) || []);
    const combinedNavSet = new Set([...defaultNavigations, ...navDataSet]);
    return Array.from(combinedNavSet).filter(canSee) as NavItem[];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navData, ability, isLoading]);

  const subData: NavItem[] = useMemo(() => {
    const navSubDataSet = new Set((navSubData as NavItem[]) || []);
    const combinedSubNavSet = new Set([
      ...defaultSubNavigations,
      ...navSubDataSet,
    ]);
    return Array.from(combinedSubNavSet).filter(canSee) as NavItem[];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navSubData, ability, isLoading]);

  return { data, subData };
}
