import {
  PROJECT_SUBJECT_ACTIONS,
  SUBJECT_ACTIONS,
} from '../../../constants/user.const';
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

/** Project assignments grouped by project: [[projectId, roles], ...] */
export const getProjectAssignments = (assignments: ActiveUserRole[]) => {
  const byProject: Record<string, ActiveUserRole[]> = {};
  assignments
    .filter((a) => a.xrefId)
    .forEach((a) => {
      const id = a.xrefId as string;
      byProject[id] = [...(byProject[id] ?? []), a];
    });
  return Object.entries(byProject);
};
