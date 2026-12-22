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
  { id: ACTIONS.APPROVE, label: 'Approve' },
];

export const SUBJECT_ACTIONS = {
  all: ACTION_ITEMS,
  beneficiary: ACTION_ITEMS,
  role: ACTION_ITEMS,
  settings: ACTION_ITEMS,
  user: ACTION_ITEMS,
  project: ACTION_ITEMS,
  platform_vendor: ACTION_ITEMS,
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
