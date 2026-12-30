import { z } from 'zod';
import { ApprovalFlowLayer, ApprovalFlowSettings } from './types';

type Raw = Record<string, unknown> | undefined;

// AA's settings list lowercases every key, so read either spelling.
const pick = (obj: Raw, key: string) => obj?.[key] ?? obj?.[key.toLowerCase()];

const asObject = (value: unknown): Raw =>
  value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : undefined;

export const parseApprovalFlowSettings = (
  raw: unknown,
): ApprovalFlowSettings => {
  const value = asObject(raw);
  const enabledFor = asObject(pick(value, 'enabledFor'));
  const layers = pick(value, 'layers');
  return {
    enabledFor: {
      PAYOUT: pick(enabledFor, 'PAYOUT') === true,
      DISBURSEMENT: pick(enabledFor, 'DISBURSEMENT') === true,
    },
    layers: Array.isArray(layers)
      ? layers.map((layer): ApprovalFlowLayer => {
          const item = asObject(layer);
          const emails = pick(item, 'notifyEmails');
          return {
            label: String(item?.['label'] ?? ''),
            role: String(item?.['role'] ?? ''),
            notifyEmails: Array.isArray(emails) ? emails : [],
          };
        })
      : [],
  };
};

export const MAX_APPROVAL_LAYERS = 10;

export type ApprovalFlowIssue =
  | { code: 'LABEL_REQUIRED' | 'ROLE_REQUIRED'; level: number }
  | { code: 'INVALID_EMAIL'; level: number; email: string }
  | { code: 'TOO_MANY_LAYERS'; max: number };

const isValidEmail = (email: string) =>
  z.string().email().safeParse(email).success;

export const parseEmailList = (text: string): string[] =>
  text
    .split(/[\s,;]+/)
    .map((email) => email.trim())
    .filter(Boolean);

export const normalizeApprovalFlow = (
  settings: ApprovalFlowSettings,
): ApprovalFlowSettings => ({
  enabledFor: {
    PAYOUT: settings.enabledFor.PAYOUT === true,
    DISBURSEMENT: settings.enabledFor.DISBURSEMENT === true,
  },
  layers: settings.layers.map((layer) => ({
    label: layer.label.trim(),
    role: layer.role.trim(),
    notifyEmails: layer.notifyEmails
      .map((email) => email.trim())
      .filter(Boolean),
  })),
});

export const approvalFlowIssues = (
  settings: ApprovalFlowSettings,
): ApprovalFlowIssue[] => {
  const issues: ApprovalFlowIssue[] = [];
  if (settings.layers.length > MAX_APPROVAL_LAYERS) {
    issues.push({ code: 'TOO_MANY_LAYERS', max: MAX_APPROVAL_LAYERS });
  }
  normalizeApprovalFlow(settings).layers.forEach((layer, index) => {
    const level = index + 1;
    if (!layer.label) issues.push({ code: 'LABEL_REQUIRED', level });
    if (!layer.role) issues.push({ code: 'ROLE_REQUIRED', level });
    const email = layer.notifyEmails.find((value) => !isValidEmail(value));
    if (email !== undefined) {
      issues.push({ code: 'INVALID_EMAIL', level, email });
    }
  });
  return issues;
};
