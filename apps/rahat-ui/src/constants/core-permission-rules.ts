import { ACTIONS, SUBJECTS } from './ability.constants';

/**
 * A default core permission rule: if a project section has any of `actions`
 * ticked in the role editor, the `requires` core permissions are added (and
 * removed again once none of them is ticked).
 */
export type CorePermissionRule = {
  /** Project section (a SUBJECTS value), e.g. SUBJECTS.PAYOUT */
  project: string;
  /** Project actions that trigger the rule */
  actions: string[];
  /** Core section (SUBJECTS value) -> core actions to add */
  requires: Partial<Record<string, string[]>>;
};

/**
 * Project actions -> core permissions they need (the data they work on).
 * To add or change a default, edit only this list. Use SUBJECTS / ACTIONS so a
 * typo fails to compile.
 */
export const CORE_PERMISSION_RULES: CorePermissionRule[] = [
  {
    project: SUBJECTS.FUND_MANAGEMENT,
    actions: [
      ACTIONS.DISBURSE,
      ACTIONS.DISBURSE_ALL,
      ACTIONS.CREATE,
      ACTIONS.MANAGE,
    ],
    requires: {
      [SUBJECTS.BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
  },
  {
    project: SUBJECTS.INKIND,
    actions: [ACTIONS.CREATE, ACTIONS.MANAGE],
    requires: {
      [SUBJECTS.BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
  },
  {
    project: SUBJECTS.PAYOUT,
    actions: [ACTIONS.CREATE, ACTIONS.MANAGE],
    requires: {
      [SUBJECTS.BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
  },
];
