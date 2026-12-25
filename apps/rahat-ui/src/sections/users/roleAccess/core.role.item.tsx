import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { ActiveUserRole } from '../use.user.active.roles';
import { CORE_SUBJECTS, permissionsOf } from './role.access.utils';
import PermissionToggle from './permission.toggle';
import PermissionChips from './permission.chips';
import { useLabelDigits } from '../../../utils/i18n/number';

type IProps = {
  assignment: ActiveUserRole;
  canDelete: boolean;
  onDelete: (roleName: string, xrefId?: string | null) => void;
};

/** One role in "Core access": name, count, show/hide, delete (global only) */
export default function CoreRoleItem({
  assignment,
  canDelete,
  onDelete,
}: IProps) {
  const t = useTranslations('USERS_DETAIL');
  const toLocalDigits = useLabelDigits();
  const [isOpen, setIsOpen] = useState(false);
  const permissions = permissionsOf(assignment, CORE_SUBJECTS);

  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <p className="font-medium text-sm truncate">
            {assignment.Role?.name}
          </p>
          <Badge variant="secondary">
            {toLocalDigits(
              t('PERMISSIONS_COUNT', { count: permissions.length }),
            )}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <PermissionToggle
            isOpen={isOpen}
            onToggle={() => setIsOpen((open) => !open)}
          />
          {canDelete && !assignment.xrefId && (
            <Trash2
              onClick={() => onDelete(assignment.Role.name, assignment.xrefId)}
              size={15}
              strokeWidth={1.5}
              className="cursor-pointer text-muted-foreground hover:text-destructive"
            />
          )}
        </div>
      </div>
      {isOpen && <PermissionChips permissions={permissions} />}
    </div>
  );
}
