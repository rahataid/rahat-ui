import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FolderKanban, Trash2 } from 'lucide-react';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { ActiveUserRole } from '../use.user.active.roles';
import { PROJECT_SUBJECTS, permissionsOf } from './role.access.utils';
import PermissionToggle from './permission.toggle';
import PermissionChips from './permission.chips';
import { useLabelDigits } from '../../../utils/i18n/number';

type IProps = {
  projectName: string;
  roles: ActiveUserRole[];
  canDelete: boolean;
  onDelete: (roleName: string, xrefId?: string | null) => void;
};

/** One project in "Project access": name, role count, show/hide its roles */
export default function ProjectAccessItem({
  projectName,
  roles,
  canDelete,
  onDelete,
}: IProps) {
  const t = useTranslations('USERS_DETAIL');
  const toLocalDigits = useLabelDigits();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FolderKanban className="h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="font-medium text-sm truncate">{projectName}</p>
          <Badge variant="secondary">
            {toLocalDigits(t('ROLES_COUNT', { count: roles.length }))}
          </Badge>
        </div>
        <PermissionToggle
          isOpen={isOpen}
          onToggle={() => setIsOpen((open) => !open)}
        />
      </div>

      {isOpen && (
        <div className="mt-3 divide-y border-t pt-3">
          {roles.map((a) => {
            const permissions = permissionsOf(a, PROJECT_SUBJECTS);
            return (
              <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-sm">{a.Role?.name}</p>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">
                      {toLocalDigits(
                        t('PERMISSIONS_COUNT', { count: permissions.length }),
                      )}
                    </span>
                    {canDelete && (
                      <Trash2
                        onClick={() => onDelete(a.Role.name, a.xrefId)}
                        size={15}
                        strokeWidth={1.5}
                        className="cursor-pointer text-muted-foreground hover:text-destructive"
                      />
                    )}
                  </div>
                </div>
                <PermissionChips permissions={permissions} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
