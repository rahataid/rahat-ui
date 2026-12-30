import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { translateValue } from '../../../utils/i18n/translateValue';
import { Permission } from './role.access.utils';

type IProps = {
  permissions: Permission[];
};

/** Permission chips like "✓ User · Read" */
export default function PermissionChips({ permissions }: IProps) {
  const t = useTranslations('USERS_DETAIL');
  const tg = useTranslations('GLOBAL');
  const tp = useTranslations('USERS_ROLES_PERMISSIONS');

  const subjectLabel = (subject: string) =>
    translateValue(tg, subject, { fallbackStyle: 'humanized', silent: true });
  const actionLabel = (action: string) =>
    translateValue(tp, `PERM_${action}`, {
      fallback: action.charAt(0).toUpperCase() + action.slice(1),
      silent: true,
    });

  if (!permissions.length) {
    return (
      <p className="mt-2 text-xs text-muted-foreground">
        {t('NO_PERMISSIONS_IN_SECTION')}
      </p>
    );
  }

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {permissions.map((p) => (
        <span
          key={`${p.subject}|${p.action}`}
          className="inline-flex items-center gap-1 rounded-md border bg-muted/30 px-2 py-1 text-xs"
        >
          <Check className="h-3 w-3 text-green-600 dark:text-green-400" />
          {subjectLabel(p.subject)} · {actionLabel(p.action)}
        </span>
      ))}
    </div>
  );
}
