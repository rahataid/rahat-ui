import {
  PROJECT_SUBJECT_ACTIONS,
  SUBJECT_ACTIONS,
} from '../../../constants/user.const';
import { ALL_PROJECTS } from '../project.roles';
import { ActiveUserRole } from '../use.user.active.roles';

export type Permission = { subject: string; action: string };

export const CORE_SUBJECTS = new Set(Object.keys(SUBJECT_ACTIONS));
export const PROJECT_SUBJECTS = new Set(Object.keys(PROJECT_SUBJECT_ACTIONS));

/** A role's permissions for the given subjects (core or project). */
export const permissionsOf = (
  assignment: ActiveUserRole,
  subjects: Set<string>,
): Permission[] =>
  (assignment.Role?.Permission ?? [])
    .filter((p) => !p.inverted && subjects.has(p.subject))
    .map((p) => ({ subject: p.subject, action: p.action }));

/** Distinct subject + action pairs across roles. */
export const countUnique = (lists: Permission[][]) =>
  new Set(lists.flat().map((p) => `${p.subject}|${p.action}`)).size;

/**
 * Core permissions apply from every assignment (global or project), so a role
 * assigned only in a project still grants its core permissions. One entry per
 * role; the global assignment is preferred so it can be deleted from Core.
 */
export const getCoreAssignments = (assignments: ActiveUserRole[]) => {
  const byRole = new Map<number, ActiveUserRole>();
  [...assignments]
    .sort((a, b) => Number(!!a.xrefId) - Number(!!b.xrefId))
    .forEach((a) => {
      const hasCore = permissionsOf(a, CORE_SUBJECTS).length > 0;
      if ((!a.xrefId || hasCore) && !byRole.has(a.roleId)) {
        byRole.set(a.roleId, a);
      }
    });
  return Array.from(byRole.values());
};

/**
 * Project assignments grouped by project: [[projectId, roles], ...]. A role on
 * all projects (`*`) is listed under each one, once per role.
 */
export const getProjectAssignments = (
  assignments: ActiveUserRole[],
  allProjectIds: string[],
) => {
  const byProject: Record<string, Map<number, ActiveUserRole>> = {};
  const add = (projectId: string, a: ActiveUserRole) => {
    byProject[projectId] = byProject[projectId] ?? new Map();
    byProject[projectId].set(a.roleId, a);
  };
  // `*` rows last, so they replace a direct row of the same role
  [...assignments]
    .filter((a) => a.xrefId)
    .sort(
      (a, b) =>
        Number(a.xrefId === ALL_PROJECTS) - Number(b.xrefId === ALL_PROJECTS),
    )
    .forEach((a) => {
      const ids =
        a.xrefId === ALL_PROJECTS ? allProjectIds : [a.xrefId as string];
      ids.forEach((id) => add(id, a));
    });
  // Project list order, then the order the roles came in
  const position = (id: string) => {
    const index = allProjectIds.indexOf(id);
    return index < 0 ? allProjectIds.length : index;
  };
  return Object.entries(byProject)
    .sort(([a], [b]) => position(a) - position(b))
    .map(
      ([id, roles]) =>
        [
          id,
          Array.from(roles.values()).sort(
            (a, b) => assignments.indexOf(a) - assignments.indexOf(b),
          ),
        ] as [string, ActiveUserRole[]],
    );
};
