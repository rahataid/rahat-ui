import { ACTIONS, SUBJECTS } from './ability.constants';

/**
 * A default permission rule: if a project section has any of `actions` ticked
 * in the role editor, these permissions are added automatically.
 */
export type CorePermissionRule = {
  /**
   * Section whose actions trigger the rule (a SUBJECTS value): a project
   * section (e.g. SUBJECTS.PAYOUT) or a core section (e.g. SUBJECTS.USER)
   */
  project: string;
  /** Project actions that trigger the rule */
  actions: string[];
  /** Core section -> core actions to add (removed again when released) */
  requires?: Partial<Record<string, string[]>>;
  /** Other project section -> project actions to add (locked while required) */
  requiresInProject?: Partial<Record<string, string[]>>;
};

/**
 * Project actions -> the core / project permissions they need.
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
    requiresInProject: {
      [SUBJECTS.FUND_MANAGEMENT]: [ACTIONS.READ],
      [SUBJECTS.PROJECT_BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.VENDOR]: [ACTIONS.READ],
    },
  },
  {
    project: SUBJECTS.INKIND,
    actions: [ACTIONS.CREATE, ACTIONS.MANAGE],
    requires: {
      [SUBJECTS.BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
    requiresInProject: {
      [SUBJECTS.INKIND]: [ACTIONS.READ],
      [SUBJECTS.PROJECT_BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.VENDOR]: [ACTIONS.READ],
    },
  },
  {
    project: SUBJECTS.PAYOUT,
    actions: [ACTIONS.CREATE, ACTIONS.MANAGE],
    requires: {
      [SUBJECTS.BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
    requiresInProject: {
      [SUBJECTS.PAYOUT]: [ACTIONS.READ],
      [SUBJECTS.PROJECT_BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.VENDOR]: [ACTIONS.READ],
    },
  },
  {
    project: SUBJECTS.COMMUNICATION_LOG,
    actions: [ACTIONS.CREATE, ACTIONS.MANAGE, ACTIONS.UPDATE],
    requires: {
      [SUBJECTS.USER]: [ACTIONS.READ], // core: User → read
      [SUBJECTS.BENEFICIARY]: [ACTIONS.READ], // core: Beneficiary → read
    },
    requiresInProject: {
      [SUBJECTS.STAKEHOLDER]: [ACTIONS.READ],
      [SUBJECTS.ACTIVITY]: [ACTIONS.READ],
      [SUBJECTS.COMMUNICATION_LOG]: [ACTIONS.READ],
    },
  },
  {
    project: SUBJECTS.VENDOR,
    actions: [ACTIONS.MANAGE],
    requires: {
      [SUBJECTS.VENDOR_PLATFORM]: [ACTIONS.READ],
    },
    requiresInProject: {
      [SUBJECTS.PROJECT_BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.VENDOR]: [ACTIONS.READ],
    },
  },
  {
    project: SUBJECTS.ACTIVITY,
    actions: [ACTIONS.MANAGE, ACTIONS.CREATE],
    requires: {
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
    requiresInProject: {
      [SUBJECTS.ACTIVITY]: [ACTIONS.READ],
      [SUBJECTS.PHASE]: [ACTIONS.READ],
      [SUBJECTS.PROJECT_BENEFICIARY]: [ACTIONS.READ],
      [SUBJECTS.STAKEHOLDER]: [ACTIONS.READ],
      [SUBJECTS.TRIGGER]: [ACTIONS.READ],
    },
  },
  {
    project: SUBJECTS.TRIGGER,
    actions: [ACTIONS.MANAGE, ACTIONS.CREATE],
    requires: {
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
    requiresInProject: {
      [SUBJECTS.ACTIVITY]: [ACTIONS.READ],
      [SUBJECTS.TRIGGER]: [ACTIONS.READ],
      [SUBJECTS.PHASE]: [ACTIONS.READ],
    },
  },

  {
    project: SUBJECTS.GRIEVANCE,
    actions: [ACTIONS.MANAGE, ACTIONS.CREATE, ACTIONS.UPDATE],
    requires: {
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
    requiresInProject: {
      [SUBJECTS.GRIEVANCE]: [ACTIONS.READ],
    },
  },

  {
    project: SUBJECTS.GROUP_CASH_TRANSFER,
    actions: [ACTIONS.MANAGE, ACTIONS.CREATE, ACTIONS.UPDATE],
    requires: {
      [SUBJECTS.USER]: [ACTIONS.READ],
    },
    requiresInProject: {
      [SUBJECTS.GROUP_CASH_TRANSFER]: [ACTIONS.READ],
    },
  },

  // Core section: managing users needs to see them (Read is hidden, saved with View)
  {
    project: SUBJECTS.USER,
    actions: [ACTIONS.CREATE, ACTIONS.MANAGE, ACTIONS.UPDATE, ACTIONS.DELETE],
    requires: {
      [SUBJECTS.USER]: [ACTIONS.READ, ACTIONS.VIEW],
    },
  },
];
