export const BENEFICIARY_PII_CONFIG = 'BENEFICIARY_PII_CONFIG';

export type Attribute = 'name' | 'phone' | 'age';

/** Personal data is shown only when the project setting explicitly says so. */
export function isPiiVisible(settingValue: unknown): boolean {
  // Match the key in any casing, as settings are typed in by hand.
  const showPii = Object.entries(settingValue ?? {}).find(
    ([key]) => key.toLowerCase() === 'showpii',
  )?.[1];
  // The Add Setting form saves every value as a string.
  return String(showPii).trim().toLowerCase() === 'true';
}

export function getAttribute(
  beneficiary: any,
  attribute: Attribute,
): string | number | undefined {
  const { pii, projectData, extras } = beneficiary ?? {};
  // Lists call the personal record `piiData`; group members call it `pii`.
  const piiData = beneficiary?.piiData ?? pii;
  // Imported fields sit in `extras`, on the row or on the merged records.
  const allExtras = [extras, projectData?.extras, piiData?.extras];

  const sources =
    attribute === 'age'
      ? [projectData, ...allExtras, beneficiary]
      : [...allExtras, piiData, projectData, beneficiary];

  return sources
    .map((source) => source?.[attribute])
    .find(
      (value) =>
        value !== undefined &&
        value !== null &&
        value !== '' &&
        value !== 'N/A',
    );
}

/** The family size the allocation formula would use, if there is one. */
export function getFamilySize(beneficiary: any): number | undefined {
  const { extras } = beneficiary ?? {};
  return [
    extras?.family_size,
    extras?.total_number_of_family_members,
    extras?.number_of_family_members,
    extras?.total_family_members,
  ]
    .map((value) => Math.floor(Number(value)))
    .find((value) => Number.isFinite(value) && value > 0);
}

/** Extras keys that the details page already shows as their own fields. */
const SHOWN_KEYS = [
  'name',
  'age',
  'phone',
  'gender',
  'location',
  'ward_no',
  'bankedstatus',
  'phonestatus',
  'internetstatus',
  'bankaccount',
];

export function getExtraFields(
  beneficiary: any,
): Array<{ key: string; label: string; value: string | number | boolean }> {
  const { piiData, projectData, extras } = beneficiary ?? {};
  // The row's own extras come first in order and, spread again, win on value.
  const merged = {
    ...extras,
    ...piiData?.extras,
    ...projectData?.extras,
    ...extras,
  };

  return Object.entries(merged).flatMap(([key, raw]) => {
    const value = Array.isArray(raw)
      ? raw.filter((item) => typeof item !== 'object').join(', ')
      : raw;
    const isEmpty =
      value === undefined || value === null || value === '' || value === 'N/A';
    if (
      SHOWN_KEYS.includes(key.toLowerCase()) ||
      isEmpty ||
      typeof value === 'object'
    )
      return [];

    const label = key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    return [{ key, label, value: value as string | number | boolean }];
  });
}
