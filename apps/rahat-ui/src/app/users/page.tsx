import { getTranslations } from 'next-intl/server';
import UserView from '../../sections/users/user.view';
import GlobalPermissionGuard from 'apps/rahat-ui/src/components/global-can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';

export async function generateMetadata() {
  const t = await getTranslations('USERS_LIST');
  return { title: t('SYSTEM_USERS') };
}

export default function BeneficiaryPage() {
  return (
    <GlobalPermissionGuard action={ACTIONS.VIEW} subject={SUBJECTS.USER}>
      <UserView />
    </GlobalPermissionGuard>
  );
}
