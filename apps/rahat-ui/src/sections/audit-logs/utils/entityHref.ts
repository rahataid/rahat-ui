import { paths } from 'apps/rahat-ui/src/routes/paths';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Map an audit entry's entity to a UI page, when one exists.
 * The backend derives entityType from the route, so the same entity can show
 * up singular (project actions) or plural (REST routes).
 * Only uuid-addressed pages are linked; anything else renders as plain text.
 */
export function entityHref(
  entityType?: string | null,
  entityId?: string | null,
): string | null {
  if (!entityType || !entityId || !UUID_RE.test(entityId)) return null;

  switch (entityType.toLowerCase()) {
    case 'beneficiary':
    case 'beneficiaries':
      return paths.dashboard.beneficiary.detail(entityId);
    case 'user':
    case 'users':
      return `${paths.user.root}/${entityId}`;
    default:
      return null;
  }
}
