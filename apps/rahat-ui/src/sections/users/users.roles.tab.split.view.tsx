import { useTranslations } from 'next-intl';
import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { User } from '@rumsan/sdk/types';
import { useUserStore } from '@rumsan/react-query';
import { useProjectList } from '@rahat-ui/query';
import { UUID } from 'crypto';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import AssignRoleDialog from './assign.role.dialog';
import { ActiveUserRole, useUserActiveRoles } from './use.user.active.roles';
import { useUsersRolesTableColumns } from './use.users.roles.table.columns';
import ConfirmationDialog from '../../common/confirmationDialog';
import { useBoolean } from '../../hooks/use-boolean';
import {
  PROJECT_SUBJECT_ACTIONS,
  SUBJECT_ACTIONS,
} from '../../constants/user.const';
import { translateValue } from '../../utils/i18n/translateValue';

type IProps = {
  userDetail: User;
};

const CORE_SUBJECTS = new Set(Object.keys(SUBJECT_ACTIONS));
const PROJECT_SUBJECTS = new Set(Object.keys(PROJECT_SUBJECT_ACTIONS));

/** A role's permissions for the given subjects, grouped by subject. */
const permissionsBySubject = (
  assignment: ActiveUserRole,
  subjects: Set<string>,
): [string, string[]][] => {
  const grouped: Record<string, string[]> = {};
  for (const p of assignment.Role?.Permission ?? []) {
    if (p.inverted || !subjects.has(p.subject)) continue;
    grouped[p.subject] = [...(grouped[p.subject] ?? []), p.action];
  }
  return Object.entries(grouped);
};

export default function UsersRolesTabSplitView({ userDetail }: IProps) {
  const t = useTranslations('USERS_DETAIL');
  const tg = useTranslations('GLOBAL');
  const tp = useTranslations('USERS_ROLES_PERMISSIONS');
  const user = useUserStore((state) => state.user);
  const loggedUserRoles = React.useMemo(() => user?.data?.roles, [user]);
  const deleteRoleConfirmDialog = useBoolean(false);
  const [roleToDelete, setRoleToDelete] = useState<{
    name: string;
    xrefId?: string | null;
  } | null>(null);

  const { data: roleList, isLoading } = useUserActiveRoles(
    userDetail?.uuid as UUID,
  );
  const { data: projectList } = useProjectList();

  const projectNameByUuid = React.useMemo(() => {
    const map: Record<string, string> = {};
    (projectList?.data || []).forEach((project) => {
      if (project.uuid && project.name) {
        map[project.uuid] = project.name;
      }
    });
    return map;
  }, [projectList]);

  const handleDelete = (roleName: string, xrefId?: string | null) => {
    setRoleToDelete({ name: roleName, xrefId });
    deleteRoleConfirmDialog.onTrue();
  };

  const deleteConfirmation = async () => {
    if (!roleToDelete) return;

    await deleteUserRole([roleToDelete.name], roleToDelete.xrefId);
    setRoleToDelete(null);
    deleteRoleConfirmDialog.onFalse();
  };
  const { deleteUserRole, isDeleting } = useUsersRolesTableColumns({
    loggedUserRoles,
    userUUID: userDetail?.uuid as UUID,
    projectNameByUuid,
    handleDelete,
  });

  // Core = assigned without a project; Projects = grouped by project
  const assignments: ActiveUserRole[] = roleList?.data || [];
  const coreAssignments = assignments.filter((a) => !a.xrefId);
  const projectAssignments = React.useMemo(() => {
    const byProject: Record<string, ActiveUserRole[]> = {};
    assignments
      .filter((a) => a.xrefId)
      .forEach((a) => {
        const id = a.xrefId as string;
        byProject[id] = [...(byProject[id] ?? []), a];
      });
    return Object.entries(byProject);
  }, [assignments]);

  const subjectLabel = (subject: string) =>
    translateValue(tg, subject, { fallbackStyle: 'humanized', silent: true });
  const actionLabel = (action: string) =>
    translateValue(tp, `PERM_${action}`, {
      fallback: action.charAt(0).toUpperCase() + action.slice(1),
      silent: true,
    });

  const renderAssignment = (a: ActiveUserRole, subjects: Set<string>) => {
    const permissions = permissionsBySubject(a, subjects);
    return (
      <div key={a.id} className="rounded-md border p-3">
        <div className="flex items-center justify-between">
          <p className="font-medium">{a.Role?.name}</p>
          <Trash2
            onClick={() => handleDelete(a.Role.name, a.xrefId)}
            size={18}
            strokeWidth={1.5}
            className="cursor-pointer"
          />
        </div>
        {permissions.length ? (
          <div className="mt-2 space-y-1">
            {permissions.map(([subject, actions]) => (
              <div
                key={subject}
                className="flex flex-wrap items-center gap-1 text-sm"
              >
                <span className="text-muted-foreground mr-1">
                  {subjectLabel(subject)}:
                </span>
                {actions.map((action) => (
                  <Badge key={action} variant="secondary">
                    {actionLabel(action)}
                  </Badge>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {t('NO_PERMISSIONS_IN_SECTION')}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="p-4 flex flex-col space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="font-medium">{t('USER_ROLES')}</h1>
        {(loggedUserRoles?.includes('Admin') ||
          loggedUserRoles?.includes('Manager')) && (
          <AssignRoleDialog userDetails={userDetail} />
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{tg('LOADING')}</p>
      ) : (
        <div className="flex flex-col space-y-6 overflow-y-auto h-[calc(100vh-400px)]">
          {/* Core (General): roles assigned without a project, core permissions */}
          <section className="space-y-2">
            <h2 className="font-medium">{t('CORE_GENERAL')}</h2>
            {coreAssignments.length ? (
              coreAssignments.map((a) => renderAssignment(a, CORE_SUBJECTS))
            ) : (
              <p className="text-sm text-muted-foreground">
                {t('NO_CORE_ROLES')}
              </p>
            )}
          </section>

          {/* Projects: roles assigned in a project, project permissions */}
          <section className="space-y-3">
            <h2 className="font-medium">{tg('PROJECTS')}</h2>
            {projectAssignments.length ? (
              projectAssignments.map(([projectId, roles]) => (
                <div key={projectId} className="space-y-2">
                  <p className="text-sm font-medium text-primary">
                    {projectNameByUuid[projectId] || projectId}
                  </p>
                  {roles.map((a) => renderAssignment(a, PROJECT_SUBJECTS))}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                {t('NO_PROJECT_ROLES')}
              </p>
            )}
          </section>
        </div>
      )}

      <ConfirmationDialog
        isConfirmationDialogOpen={deleteRoleConfirmDialog.value}
        onCancel={() => deleteRoleConfirmDialog.onFalse()}
        onConfirm={deleteConfirmation}
        dialogTitle={t('DELETE_ROLE')}
        dialogMessage={t('DELTE_ROLE_COMFIRMATION')}
        isDestructive
        isPending={isDeleting}
      />
    </div>
  );
}
