import { useTranslations } from 'next-intl';
import React, { useState } from 'react';
import { FolderKanban, Shield, ShieldCheck } from 'lucide-react';
import { User } from '@rumsan/sdk/types';
import { useUserStore } from '@rumsan/react-query';
import { useProjectList } from '@rahat-ui/query';
import { UUID } from 'crypto';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import AssignRoleDialog from './assign.role.dialog';
import { ALL_PROJECTS, planAllOrSelected } from './project.roles';
import { useAssigToMultipleProjects } from './use.user.add.project.role';
import { ActiveUserRole, useUserActiveRoles } from './use.user.active.roles';
import { useUsersRolesTableColumns } from './use.users.roles.table.columns';
import ConfirmationDialog from '../../common/confirmationDialog';
import { useBoolean } from '../../hooks/use-boolean';
import {
  CORE_SUBJECTS,
  countUnique,
  getCoreAssignments,
  getProjectAssignments,
  permissionsOf,
} from './roleAccess/role.access.utils';
import AccessSectionHeader from './roleAccess/access.section.header';
import CoreRoleItem from './roleAccess/core.role.item';
import ProjectAccessItem from './roleAccess/project.access.item';
import { useLabelDigits } from '../../utils/i18n/number';

type IProps = {
  userDetail: User;
};

export default function UsersRolesTabSplitView({ userDetail }: IProps) {
  const t = useTranslations('USERS_DETAIL');
  const toLocalDigits = useLabelDigits();
  const tg = useTranslations('GLOBAL');
  const user = useUserStore((state) => state.user);
  const loggedUserRoles = React.useMemo(() => user?.data?.roles, [user]);
  const canAssign =
    loggedUserRoles?.includes('Admin') || loggedUserRoles?.includes('Manager');
  const deleteRoleConfirmDialog = useBoolean(false);
  const [roleToDelete, setRoleToDelete] = useState<{
    name: string;
    xrefId?: string | null;
    projectId?: string;
  } | null>(null);
  const assignRole = useAssigToMultipleProjects();

  const { data: roleList, isLoading } = useUserActiveRoles(
    userDetail?.uuid as UUID,
  );
  const { data: projectList, isLoading: isLoadingProjects } = useProjectList();
  const allProjectIds = React.useMemo(
    () => (projectList?.data || []).map((project) => project.uuid as string),
    [projectList],
  );

  const projectNameByUuid = React.useMemo(() => {
    const map: Record<string, string> = {};
    (projectList?.data || []).forEach((project) => {
      if (project.uuid && project.name) map[project.uuid] = project.name;
    });
    return map;
  }, [projectList]);

  const handleDelete = (
    roleName: string,
    xrefId?: string | null,
    projectId?: string,
  ) => {
    setRoleToDelete({ name: roleName, xrefId, projectId });
    deleteRoleConfirmDialog.onTrue();
  };

  const deleteConfirmation = async () => {
    if (!roleToDelete) return;
    const { name, xrefId, projectId } = roleToDelete;
    if (xrefId === ALL_PROJECTS && projectId) {
      await removeFromOneProject(name, projectId);
    } else {
      await deleteUserRole([name], xrefId);
    }
    setRoleToDelete(null);
    deleteRoleConfirmDialog.onFalse();
  };
  const { deleteUserRole, isDeleting } = useUsersRolesTableColumns({
    loggedUserRoles,
    userUUID: userDetail?.uuid as UUID,
    projectNameByUuid,
    handleDelete,
  });

  const assignments: ActiveUserRole[] = React.useMemo(
    () => roleList?.data || [],
    [roleList],
  );
  
  const removeFromOneProject = async (roleName: string, projectId: string) => {
    const held = assignments
      .filter((a) => a.Role?.name === roleName && a.xrefId)
      .map((a) => a.xrefId as string);
    const { assign, remove } = planAllOrSelected(
      allProjectIds.filter((id) => id !== projectId),
      held,
    );
    if (assign.length > 0) {
      await assignRole.mutateAsync({
        uuid: userDetail?.uuid as UUID,
        data: {
          roles: assign.map((xrefId) => ({ name: roleName, xrefId })),
        },
      });
    }
    for (const xrefId of remove) {
      await deleteUserRole([roleName], xrefId);
    }
  };
  const coreAssignments = React.useMemo(
    () => getCoreAssignments(assignments),
    [assignments],
  );
  const projectAssignments = React.useMemo(
    () => getProjectAssignments(assignments, allProjectIds),
    [assignments, allProjectIds],
  );
  const corePermissionCount = countUnique(
    coreAssignments.map((a) => permissionsOf(a, CORE_SUBJECTS)),
  );

  return (
    <div className="p-4 flex flex-col space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-medium">{t('USER_ROLES')}</h1>
        {canAssign && (
          <AssignRoleDialog
            userDetails={userDetail}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 px-3 text-xs"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('ASSIGN_OR_UPDATE_ROLES')}
              </Button>
            }
          />
        )}
      </div>

      {isLoading || isLoadingProjects ? (
        <p className="text-sm text-muted-foreground">{tg('LOADING')}</p>
      ) : (
        <div className="flex flex-col space-y-4 overflow-y-auto h-[calc(100vh-400px)]">
          {/* Core access: core permissions from every assigned role */}
          <div className="rounded-md border">
            <AccessSectionHeader
              icon={
                <Shield className="h-4 w-4 text-green-600 dark:text-green-400" />
              }
              title={t('CORE_ACCESS')}
              hint={t('CORE_ACCESS_HINT')}
              count={toLocalDigits(
                t('PERMISSIONS_COUNT', { count: corePermissionCount }),
              )}
            />
            <div className="divide-y px-4 py-3">
              {coreAssignments.length ? (
                coreAssignments.map((a) => (
                  <CoreRoleItem
                    key={a.id}
                    assignment={a}
                    canDelete={!!canAssign}
                    onDelete={handleDelete}
                  />
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t('NO_CORE_ROLES')}
                </p>
              )}
            </div>
          </div>

          {/* Project access: roles per project, project permissions */}
          <div className="rounded-md border">
            <AccessSectionHeader
              icon={
                <FolderKanban className="h-4 w-4 text-green-600 dark:text-green-400" />
              }
              title={t('PROJECT_ACCESS')}
              hint={t('PROJECT_ACCESS_HINT')}
              count={toLocalDigits(
                t('PROJECTS_COUNT', { count: projectAssignments.length }),
              )}
            />
            <div className="divide-y">
              {projectAssignments.length ? (
                projectAssignments.map(([projectId, roles]) => (
                  <ProjectAccessItem
                    key={projectId}
                    projectName={projectNameByUuid[projectId] || projectId}
                    roles={roles}
                    canDelete={!!canAssign}
                    onDelete={(roleName, xrefId) =>
                      handleDelete(roleName, xrefId, projectId)
                    }
                  />
                ))
              ) : (
                <p className="px-4 py-3 text-sm text-muted-foreground">
                  {t('NO_PROJECT_ROLES')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmationDialog
        isConfirmationDialogOpen={deleteRoleConfirmDialog.value}
        onCancel={() => deleteRoleConfirmDialog.onFalse()}
        onConfirm={deleteConfirmation}
        dialogTitle={t('DELETE_ROLE')}
        dialogMessage={
          roleToDelete?.xrefId === ALL_PROJECTS
            ? `${t('DELTE_ROLE_COMFIRMATION')} ${t('NEW_PROJECTS_NOT_ADDED')}`
            : t('DELTE_ROLE_COMFIRMATION')
        }
        isDestructive
        isPending={isDeleting || assignRole.isPending}
      />
    </div>
  );
}
