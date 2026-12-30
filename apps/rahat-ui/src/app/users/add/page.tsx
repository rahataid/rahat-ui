import AddUser from 'apps/rahat-ui/src/sections/users/addUser';
import React from 'react';
import GlobalPermissionGuard from 'apps/rahat-ui/src/components/global-can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';

const AddUserPage = () => {
  return (
    <GlobalPermissionGuard action={ACTIONS.CREATE} subject={SUBJECTS.USER}>
      <AddUser />
    </GlobalPermissionGuard>
  );
};

export default AddUserPage;
