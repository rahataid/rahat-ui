'use client';

import { UsersEditView } from 'apps/rahat-ui/src/sections/users';
import GlobalPermissionGuard from 'apps/rahat-ui/src/components/global-can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';

const Page = () => {
  return (
    <GlobalPermissionGuard action={ACTIONS.UPDATE} subject={SUBJECTS.USER}>
      <UsersEditView />
    </GlobalPermissionGuard>
  );
};
export default Page;
