type Messages = Record<string, unknown>;

/** Flatten next-intl's nested message object into dot-separated key paths. */
const flatten = (
  source: Messages,
  prefix = '',
  result: Record<string, string> = {},
): Record<string, string> => {
  Object.entries(source).forEach(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') result[path] = value;
    else if (value && typeof value === 'object' && !Array.isArray(value)) {
      flatten(value as Messages, path, result);
    }
  });
  return result;
};

const REPORT_LABEL_NAMESPACE = 'DASHBOARD_REPORT_LABELS.';

/**
 * Build the English -> localized pairs a report export needs. `labels` comes
 * from the AA service and includes DB-sourced values (survey options, channels,
 * bucket names), so the caller never has to duplicate those in backend code.
 * Only requested labels are sent. Matching ignores case, and the dedicated
 * dashboard-report namespace wins over a coincidental match elsewhere in the
 * message catalogue.
 */
export const buildReportTranslations = (
  englishMessages: Messages,
  localizedMessages: Messages,
  labels: string[],
): Record<string, string> => {
  const english = flatten(englishMessages);
  const localized = flatten(localizedMessages);
  const byLower = new Map<string, string>();

  Object.entries(english).forEach(([key, source]) => {
    const original = source.trim();
    if (!original || original.includes('{') || original.includes('}')) return;
    const translated = localized[key]?.trim();
    if (!translated || translated === original) return;

    const lower = original.toLowerCase();
    if (!byLower.has(lower) || key.startsWith(REPORT_LABEL_NAMESPACE)) {
      byLower.set(lower, translated);
    }
  });

  const translations: Record<string, string> = {};
  labels.forEach((label) => {
    const original = label.trim();
    const found = byLower.get(original.toLowerCase());
    // Key by the exact string the backend will render (case included).
    if (found) translations[original] = found;
  });

  return translations;
};
