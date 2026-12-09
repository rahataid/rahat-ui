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
];

export const SUBJECT_ACTIONS = {
  all: ACTION_ITEMS,
  beneficiary: ACTION_ITEMS,
  role: ACTION_ITEMS,
  settings: ACTION_ITEMS,
  user: ACTION_ITEMS,
  project: ACTION_ITEMS,
  platform_vendor: ACTION_ITEMS,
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
