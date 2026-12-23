export const BENEFICIARY_PII_CONFIG = 'BENEFICIARY_PII_CONFIG';

export type Attribute =
  | 'name'
  | 'phone'
  | 'email'
  | 'age'
  | 'gender'
  | 'location'
  | 'wardNo'
  | 'bankedStatus'
  | 'phoneStatus'
  | 'internetStatus';

/** Personal data is shown only when the project setting explicitly says so. */
export function isPiiVisible(settingValue: unknown): boolean {
  // Match the key in any casing, as settings are typed in by hand.
  const showPii = Object.entries(settingValue ?? {}).find(
    ([key]) => key.toLowerCase() === 'showpii',
  )?.[1];
  // The Add Setting form saves every value as a string.
  return String(showPii).trim().toLowerCase() === 'true';
}

const EXTRAS_FIRST: Attribute[] = ['name', 'age', 'phone', 'email'];

export function getAttribute(
  beneficiary: any,
  attribute: Attribute,
): string | number | undefined {
  const { piiData, projectData, extras } = beneficiary ?? {};
  const key = attribute === 'wardNo' ? 'ward_no' : attribute;
  // Imported fields sit in `extras`, on the row or on the merged records.
  const allExtras = [extras, projectData?.extras, piiData?.extras];

  const sources =
    attribute === 'wardNo'
      ? allExtras
      : EXTRAS_FIRST.includes(attribute)
      ? [...allExtras, piiData, projectData, beneficiary]
      : [projectData, ...allExtras, beneficiary];

  return sources
    .map((source) => source?.[key])
    .find(
      (value) =>
        value !== undefined &&
        value !== null &&
        value !== '' &&
        value !== 'N/A',
    );
}
