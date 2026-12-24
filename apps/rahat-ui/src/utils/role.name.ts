/**
 * Role names are saved without spaces (the backend only allows letters,
 * digits, "_" and "-"), so spaces typed by the user become "_" when saving,
 * and "_" is shown as a space when displaying.
 */

/** "Permission test role" → "Permission_test_role" (for saving) */
export const toRoleName = (input: string): string =>
  (input ?? '').trim().replace(/\s+/g, '_');

/** "Permission_test_role" → "Permission test role" (for display) */
export const formatRoleName = (name?: string | null): string =>
  (name ?? '').replace(/_/g, ' ');
