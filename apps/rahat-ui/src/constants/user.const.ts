// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0.
import { ACTIONS, SUBJECTS } from './ability.constants';
import { CORE_PERMISSION_RULES } from './core-permission-rules';

// If a copy of the MPL was not distributed with this file, You can obtain one at http://mozilla.org/MPL/2.0/.
export const USER_NAV_ROUTE = {
  ADD_ROLE: 'add_role',
  LIST_ROLE: 'list_role',
  DEFAULT: 'default',
  ADD_USER: 'add_user',
};

const ACTION_ITEMS = [
  ACTIONS.MANAGE,
  ACTIONS.CREATE,
  ACTIONS.READ,
  ACTIONS.UPDATE,
  ACTIONS.DELETE,
];

// Actions shown on the role detail view, in display order.
export const PERMISSIONS = [
  { id: ACTIONS.READ, label: 'Read' },
  { id: ACTIONS.CREATE, label: 'Create' },
  { id: ACTIONS.UPDATE, label: 'Update' },
  { id: ACTIONS.DELETE, label: 'Delete' },
  { id: ACTIONS.MANAGE, label: 'Access All' },
  { id: ACTIONS.DISBURSE, label: 'Disburse' },
  { id: ACTIONS.DISBURSE_ALL, label: 'Disburse All' },
  { id: ACTIONS.VIEW, label: 'View' },
  { id: ACTIONS.APPROVE, label: 'Approve' },
];

// Core subjects all have View (see CORE_FORM_ACTIONS below).
const CORE_ACTION_ITEMS = [...ACTION_ITEMS, ACTIONS.VIEW];

export const SUBJECT_ACTIONS = {
  all: CORE_ACTION_ITEMS,
  beneficiary: CORE_ACTION_ITEMS,
  role: CORE_ACTION_ITEMS,
  settings: CORE_ACTION_ITEMS,
  user: CORE_ACTION_ITEMS,
  project: CORE_ACTION_ITEMS,
  platform_vendor: CORE_ACTION_ITEMS,
  [SUBJECTS.AUDIT_LOG]: [ACTIONS.READ],
};

/** Actions the core role card offers for a subject. */
export const coreSubjectActions = (subject: string): string[] =>
  (SUBJECT_ACTIONS as Record<string, string[]>)[subject] ?? ACTION_ITEMS;

// Subjects listed here get extra actions on top of ACTION_ITEMS.
// Any subject not listed falls back to ACTION_ITEMS by default.
const PROJECT_SUBJECT_ACTION_OVERRIDES: Partial<Record<string, string[]>> = {
  [SUBJECTS.TRIGGER]: [
    ACTIONS.MANAGE,
    ACTIONS.CREATE,
    ACTIONS.READ,
    ACTIONS.UPDATE,
    ACTIONS.DELETE,
    ACTIONS.ACTIVATE,
  ],
  [SUBJECTS.PHASE]: [ACTIONS.REVERT],
  [SUBJECTS.ACTIVITY]: [
    ACTIONS.MANAGE,
    ACTIONS.CREATE,
    ACTIONS.READ,
    ACTIONS.UPDATE,
    ACTIONS.DELETE,
  ],
  [SUBJECTS.FUND_MANAGEMENT]: [
    ACTIONS.MANAGE,
    ACTIONS.CREATE,
    ACTIONS.READ,
    ACTIONS.DISBURSE,
    ACTIONS.DISBURSE_ALL,
    ACTIONS.APPROVE,
  ],
  [SUBJECTS.PAYOUT]: [
    ACTIONS.MANAGE,
    ACTIONS.CREATE,
    ACTIONS.UPDATE,
    ACTIONS.READ,
    ACTIONS.ACTIVATE,
    ACTIONS.APPROVE,
  ],
};

// `all` is a global subject owned by SUBJECT_ACTIONS; keep it out of the
// project subject list so global manage-all stays a system-level permission.
const PROJECT_EXCLUDED_SUBJECTS = new Set([
  SUBJECTS.ALL,
  SUBJECTS.USER,
  SUBJECTS.BENEFICIARY,
  SUBJECTS.SETTINGS,
  SUBJECTS.VENDOR_PLATFORM,
  // Audit logs are a core permission for now; drop this line to list them under project roles again.
  SUBJECTS.AUDIT_LOG,
]);

export const PROJECT_SUBJECT_ACTIONS: Record<string, string[]> =
  Object.fromEntries(
    Object.values(SUBJECTS)
      .filter((subject) => !PROJECT_EXCLUDED_SUBJECTS.has(subject))
      .map((subject) => [
        subject,
        PROJECT_SUBJECT_ACTION_OVERRIDES[subject] ?? ACTION_ITEMS,
      ]),
  );

/** Project checkbox click; `locked` actions (required by rules) stay on. */
export const toggleProjectAction = (
  _subject: string,
  actions: string[],
  action: string,
  locked: string[] = [],
): string[] => {
  if (actions.includes(action)) {
    if (locked.includes(action)) return actions;
    return actions.filter((a) => a !== action);
  }
  return [...actions, action];
};
// Project actions that need 'read' on the same subject (so the user can open
// the page). Ticking one auto-ticks Read, and Read stays ticked while any is on.
export const READ_REQUIRED_BY: Partial<Record<string, string[]>> = {
  [SUBJECTS.FUND_MANAGEMENT]: [
    ACTIONS.CREATE,
    ACTIONS.DISBURSE,
    ACTIONS.DISBURSE_ALL,
    ACTIONS.APPROVE,
  ],
  [SUBJECTS.PAYOUT]: [ACTIONS.APPROVE],
};

// Core checkboxes in the role form. Read is hidden; it's saved with View.
export const CORE_FORM_ACTIONS = [
  { id: ACTIONS.VIEW, label: 'View' },
  { id: ACTIONS.CREATE, label: 'Create' },
  { id: ACTIONS.UPDATE, label: 'Update' },
  { id: ACTIONS.DELETE, label: 'Delete' },
  { id: ACTIONS.MANAGE, label: 'Access All' },
];

// Rules from core-permission-rules.ts, one entry per core permission.
export const CORE_PERMISSIONS_REQUIRED_BY: {
  projectSubject: string;
  projectActions: string[];
  coreSubject: string;
  coreAction: string;
}[] = CORE_PERMISSION_RULES.flatMap((rule) =>
  Object.entries(rule.requires ?? {}).flatMap(
    ([coreSubject, coreActions = []]) =>
      coreActions.map((coreAction) => ({
        projectSubject: rule.project,
        projectActions: rule.actions,
        coreSubject,
        coreAction,
      })),
  ),
);

type PermissionMap = Record<string, string[]> | null | undefined;

/** Core actions required by the ticked project actions. */
export const lockedCoreActions = (
  projectPerms: PermissionMap,
): Record<string, string[]> => {
  const locked: Record<string, string[]> = {};
  for (const rule of CORE_PERMISSIONS_REQUIRED_BY) {
    const actions = projectPerms?.[rule.projectSubject] ?? [];
    if (
      actions.some((a) => rule.projectActions.includes(a)) &&
      !locked[rule.coreSubject]?.includes(rule.coreAction)
    ) {
      locked[rule.coreSubject] = [
        ...(locked[rule.coreSubject] ?? []),
        rule.coreAction,
      ];
    }
  }
  return locked;
};

/** Adds missing required core actions (same object if none). */
export const withRequiredCorePermissions = (
  corePerms: PermissionMap,
  projectPerms: PermissionMap,
): PermissionMap => {
  let next = corePerms;
  for (const [subject, actions] of Object.entries(
    lockedCoreActions(projectPerms),
  )) {
    const current = next?.[subject] ?? [];
    const missing = actions.filter((a) => !current.includes(a));
    if (missing.length) {
      next = { ...(next ?? {}), [subject]: [...current, ...missing] };
    }
  }
  return next;
};

/** Adds newly required core actions, removes released ones (Read stays if View is on). */
export const syncCorePermissions = (
  corePerms: PermissionMap,
  projectBefore: PermissionMap,
  projectAfter: PermissionMap,
): PermissionMap => {
  let next = withRequiredCorePermissions(corePerms, projectAfter);
  const lockedAfter = lockedCoreActions(projectAfter);
  for (const [subject, actions] of Object.entries(
    lockedCoreActions(projectBefore),
  )) {
    for (const action of actions) {
      if (lockedAfter[subject]?.includes(action)) continue;
      const current = next?.[subject] ?? [];
      if (!current.includes(action)) continue;
      if (action === ACTIONS.READ && current.includes(ACTIONS.VIEW)) continue;
      next = {
        ...(next ?? {}),
        [subject]: current.filter((a) => a !== action),
      };
    }
  }
  return next;
};

/** View needs Read: adds Read if missing. */
export const withRequiredCoreRead = (_subject: string, actions: string[]) =>
  actions.includes(ACTIONS.VIEW) && !actions.includes(ACTIONS.READ)
    ? [...actions, ACTIONS.READ]
    : actions;

/** Core checkbox click: View adds/removes Read too; `locked` actions stay on. */
export const toggleCoreAction = (
  subject: string,
  actions: string[],
  action: string,
  locked: string[] = [],
): string[] => {
  if (action === ACTIONS.VIEW) {
    if (actions.includes(ACTIONS.VIEW)) {
      return actions.filter(
        (a) =>
          a !== ACTIONS.VIEW &&
          (a !== ACTIONS.READ || locked.includes(ACTIONS.READ)),
      );
    }
    return withRequiredCoreRead(subject, [...actions, ACTIONS.VIEW]);
  }
  if (actions.includes(action)) {
    if (locked.includes(action)) return actions;
    return actions.filter((a) => a !== action);
  }
  return [...actions, action];
};

type ProjectRequirement = {
  projectSubject: string;
  projectActions: string[];
  subject: string;
  action: string;
};

// Rules' requiresInProject, one entry per required project permission.
const PROJECT_PERMISSIONS_REQUIRED_BY: ProjectRequirement[] =
  CORE_PERMISSION_RULES.flatMap((rule) =>
    Object.entries(rule.requiresInProject ?? {}).flatMap(
      ([subject, actions = []]) =>
        actions.map((action) => ({
          projectSubject: rule.project,
          projectActions: rule.actions,
          subject,
          action,
        })),
    ),
  );

/** Project actions required by other ticked project actions. */
export const lockedProjectActions = (
  projectPerms: PermissionMap,
): Record<string, string[]> => {
  const locked: Record<string, string[]> = {};
  for (const rule of PROJECT_PERMISSIONS_REQUIRED_BY) {
    const actions = projectPerms?.[rule.projectSubject] ?? [];
    if (
      actions.some((a) => rule.projectActions.includes(a)) &&
      !locked[rule.subject]?.includes(rule.action)
    ) {
      locked[rule.subject] = [...(locked[rule.subject] ?? []), rule.action];
    }
  }
  return locked;
};

/** Adds missing required project actions (same object if none). */
export const withRequiredProjectPermissions = (
  projectPerms: PermissionMap,
): PermissionMap => {
  let next = projectPerms;
  for (const [subject, actions] of Object.entries(
    lockedProjectActions(projectPerms),
  )) {
    const current = next?.[subject] ?? [];
    const missing = actions.filter((a) => !current.includes(a));
    if (missing.length) {
      next = { ...(next ?? {}), [subject]: [...current, ...missing] };
    }
  }
  return next;
};

/**
 * After a project change: adds newly required project actions and removes
 * ones only the old ticks required (e.g. unticking Communication Log create
 * removes the auto-added Stakeholder read).
 */
export const syncProjectPermissions = (
  before: PermissionMap,
  after: PermissionMap,
): PermissionMap => {
  let next = withRequiredProjectPermissions(after);
  const lockedAfter = lockedProjectActions(next);
  for (const [subject, actions] of Object.entries(
    lockedProjectActions(before),
  )) {
    for (const action of actions) {
      if (lockedAfter[subject]?.includes(action)) continue;
      const current = next?.[subject] ?? [];
      if (!current.includes(action)) continue;
      next = {
        ...(next ?? {}),
        [subject]: current.filter((a) => a !== action),
      };
    }
  }
  return next;
};
