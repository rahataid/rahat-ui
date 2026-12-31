import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FC } from 'react';
import { NavItem } from './nav-items.types';

type SettingFieldDefinitionNavProps = {
  items: NavItem[];
};

const SettingFieldDefinitionNavView: FC<SettingFieldDefinitionNavProps> = ({
  items,
}) => {
  const pathName = usePathname();

  return (
    <nav className="space-y-1 p-2">
      {items.map(({ title, path, Icon }) => {
        // Keeps the item marked on its own pages, like /settings/add
        const isOpen = pathName === path || pathName?.startsWith(`${path}/`);
        return (
          <Link
            key={path}
            href={path}
            aria-current={isOpen ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-sm p-2 hover:bg-primary hover:text-white ${
              isOpen ? 'bg-primary text-white' : ''
            }`}
          >
            <Icon
              className="shrink-0"
              size={18}
              strokeWidth={1.5}
              aria-hidden
            />
            {title}
          </Link>
        );
      })}
    </nav>
  );
};

export default SettingFieldDefinitionNavView;
