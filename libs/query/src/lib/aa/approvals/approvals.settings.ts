import { ApprovalFlowLayer, ApprovalFlowSettings } from './types';

type Raw = Record<string, unknown> | undefined;

// AA's settings list lowercases every key, so read either spelling.
const pick = (obj: Raw, key: string) =>
  obj?.[key] ?? obj?.[key.toLowerCase()];

const asObject = (value: unknown): Raw =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;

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
            label: String(item?.label ?? ''),
            notifyEmails: Array.isArray(emails) ? emails : [],
          };
        })
      : [],
  };
};
