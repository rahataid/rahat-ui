import { useTranslations } from 'next-intl';
import { ChevronDown, ChevronUp } from 'lucide-react';

type IProps = {
  isOpen: boolean;
  onToggle: () => void;
};

/** "Show permissions ⌄" / "Hide permissions ⌃" button */
export default function PermissionToggle({ isOpen, onToggle }: IProps) {
  const t = useTranslations('USERS_DETAIL');
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
    >
      {isOpen ? t('HIDE_PERMISSIONS') : t('SHOW_PERMISSIONS')}
      {isOpen ? (
        <ChevronUp className="h-3.5 w-3.5" />
      ) : (
        <ChevronDown className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
