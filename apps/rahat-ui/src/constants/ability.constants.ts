export const ACTIONS = {
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
  MANAGE: 'manage',
  DOWNLOAD: 'download',
  ACTIVATE: 'activate',
  REVERT: 'revert',
  TRIGGER: 'trigger',
  DISBURSE: 'disburse',
  DISBURSE_ALL: 'disburse all',
};

export const SUBJECTS = {
  ALL: 'all',
  USER: 'user',
  BENEFICIARY: 'beneficiary',
  VENDOR: 'vendor',
  BENEFICIARY_GROUP: 'Beneficiary Group',
  STAKEHOLDER: 'Stakeholder',
  // daily monitoring
  ACTIVITY: 'Activity',
  TRIGGER: 'Trigger',
  PHASE: 'Phase',
  FUND_MANAGEMENT: 'Fund Management',
  PAYOUT: 'Payout',
  INKIND: 'Inkind',
  COMMUNICATION_LOG: 'Communication Log',
  GRIEVANCE: 'Grievance',
  GROUP_CASH_TRANSFER: 'Group Cash Transfer',
  SETTINGS: 'settings',
};

export const approvalAction = (level: number) => `approve_level_${level}`;
