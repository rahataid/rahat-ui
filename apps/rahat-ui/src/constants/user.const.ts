// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0.
import { ACTIONS, SUBJECTS } from './ability.constants';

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
};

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
  ],
  [SUBJECTS.PAYOUT]: [
    ACTIONS.MANAGE,
    ACTIONS.CREATE,
    ACTIONS.UPDATE,
    ACTIONS.READ,
    ACTIONS.ACTIVATE,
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

// Project actions that need 'read' on the same subject (so the user can open
// the page). Ticking one auto-ticks Read, and Read stays ticked while any is on.
export const READ_REQUIRED_BY: Partial<Record<string, string[]>> = {
  [SUBJECTS.FUND_MANAGEMENT]: [
    ACTIONS.CREATE,
    ACTIONS.DISBURSE,
    ACTIONS.DISBURSE_ALL,
  ],
};

const needsRead = (subject: string, actions: string[]) =>
  actions.some((a) => READ_REQUIRED_BY[subject]?.includes(a));

/** True when Read can't be unticked because a dependent action is ticked. */
export const isReadLocked = (subject: string, actions: string[]) =>
  needsRead(subject, actions);

/** Adds Read if a dependent action is ticked but Read is missing. */
export const withRequiredRead = (subject: string, actions: string[]) =>
  needsRead(subject, actions) && !actions.includes(ACTIONS.READ)
    ? [...actions, ACTIONS.READ]
    : actions;

/** Ticks or unticks a project action, applying the Read rule above. */
export const toggleProjectAction = (
  subject: string,
  actions: string[],
  action: string,
): string[] => {
  if (actions.includes(action)) {
    if (action === ACTIONS.READ && isReadLocked(subject, actions)) {
      return actions;
    }
    return actions.filter((a) => a !== action);
  }
  return withRequiredRead(subject, [...actions, action]);
};

// Core subjects that get checkboxes beyond the standard ones in the role editor.
// Core permission checkboxes in the role form, in display order. View takes
// Read's place: Read isn't shown, but it is still saved with View (core APIs
// and most pages check 'read'), see toggleCoreAction.
export const CORE_FORM_ACTIONS = [
  { id: ACTIONS.VIEW, label: 'View' },
  { id: ACTIONS.CREATE, label: 'Create' },
  { id: ACTIONS.UPDATE, label: 'Update' },
  { id: ACTIONS.DELETE, label: 'Delete' },
  { id: ACTIONS.MANAGE, label: 'Access All' },
];

// Project actions that also need a core permission (the data they work on).
// Ticking one adds that core permission, and it stays ticked while any is on.
export const CORE_PERMISSIONS_REQUIRED_BY: {
  projectSubject: string;
  projectActions: string[];
  coreSubject: string;
  coreAction: string;
}[] = [
  // Fund Management: disburse, disburse all, create, manage
  //   -> core beneficiary read + core user read
  ...[SUBJECTS.BENEFICIARY].map((coreSubject) => ({
    projectSubject: SUBJECTS.FUND_MANAGEMENT,
    projectActions: [
      ACTIONS.DISBURSE,
      ACTIONS.DISBURSE_ALL,
      ACTIONS.CREATE,
      ACTIONS.MANAGE,
    ],
    coreSubject,
    coreAction: ACTIONS.READ,
  })),
  // Inkind: create, manage -> core beneficiary read
  {
    projectSubject: SUBJECTS.INKIND,
    projectActions: [ACTIONS.CREATE, ACTIONS.MANAGE],
    coreSubject: SUBJECTS.BENEFICIARY,
    coreAction: ACTIONS.READ,
  },
  // Payout: create, manage -> core beneficiary read
  {
    projectSubject: SUBJECTS.PAYOUT,
    projectActions: [ACTIONS.CREATE, ACTIONS.MANAGE],
    coreSubject: SUBJECTS.BENEFICIARY,
    coreAction: ACTIONS.READ,
  },
];

type PermissionMap = Record<string, string[]> | null | undefined;

/** Core actions that must stay ticked (by core subject) for these project permissions. */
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

/**
 * Adds the core actions the project permissions require. Returns the same
 * object when nothing is missing, so it is safe to call from an effect.
 */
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

/**
 * Keeps core permissions in step with a change in the project permissions:
 * adds what the new project permissions require, and removes what only the
 * old ones required (e.g. unticking both Fund Management disburse actions
 * removes core beneficiary read), except Read that View on the same subject
 * still needs. Returns the same object when nothing changes.
 */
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

/** Adds core Read when View is ticked but Read is missing. */
export const withRequiredCoreRead = (_subject: string, actions: string[]) =>
  actions.includes(ACTIONS.VIEW) && !actions.includes(ACTIONS.READ)
    ? [...actions, ACTIONS.READ]
    : actions;

/**
 * Ticks or unticks a core action in the role form.
 * - View brings Read with it; unticking View also removes Read, unless Read is
 *   in `locked` (required by a ticked project action, e.g. Fund Management
 *   disburse -> core beneficiary read).
 * - Other `locked` actions can't be unticked.
 */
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
