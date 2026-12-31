import { render, screen } from '@testing-library/react';
import SettingFieldDefinitionNavView from './settingfieldDefinition.nav.view';
import SettingFieldDefinitionLayout from './settingsFieldDefinitionLayout';
import { useSettingFieldDefinitionNavItems } from './useNavItems';

let mockPath = '/settings';
let mockCanRead = true;

jest.mock('next/navigation', () => ({ usePathname: () => mockPath }));
jest.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
jest.mock('../../hooks/useUserGlobalAbilities', () => ({
  useUserGlobalAbilities: () => ({
    ability: { can: () => mockCanRead },
    isLoading: false,
  }),
}));
jest.mock('@rahat-ui/shadcn/src/components/ui/resizable', () => ({
  ResizableHandle: () => null,
  ResizablePanel: ({ children }: any) => <div>{children}</div>,
  ResizablePanelGroup: ({ children }: any) => <div>{children}</div>,
}));
jest.mock('@rahat-ui/shadcn/src/components/ui/scroll-area', () => ({
  ScrollArea: ({ children }: any) => <div>{children}</div>,
}));

const Nav = () => (
  <SettingFieldDefinitionNavView items={useSettingFieldDefinitionNavItems()} />
);
const Layout = () => (
  <SettingFieldDefinitionLayout menuItems={useSettingFieldDefinitionNavItems()}>
    <p>PAGE</p>
  </SettingFieldDefinitionLayout>
);

describe('core settings menu', () => {
  beforeEach(() => {
    mockPath = '/settings';
    mockCanRead = true;
  });

  it('shows only the main names, each opening its list', () => {
    render(<Layout />);
    expect(
      screen
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['SETTINGS', '/settings'],
      ['AUTH_APPS', '/auth-apps'],
      ['PROJECT_INFO', '/project-info'],
      ['SITE_INFO', '/site-info'],
      ['VERSION', '/version'],
      ['HEALTH', '/health'],
    ]);
    expect(screen.queryByText('LIST')).toBeNull();
    expect(screen.getByText('PAGE')).toBeTruthy();
  });

  it.each([
    ['/settings', 'SETTINGS'],
    ['/settings/add', 'SETTINGS'],
    ['/site-info/add', 'SITE_INFO'],
    ['/health', 'HEALTH'],
  ])('marks the open section on %s', (path, name) => {
    mockPath = path;
    render(<Nav />);
    const open = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(open.map((link) => link.textContent)).toEqual([name]);
  });

  it('shows only the page when nothing in the menu is allowed', () => {
    mockCanRead = false;
    render(<Layout />);
    expect(screen.queryAllByRole('link')).toEqual([]);
    expect(screen.getByText('PAGE')).toBeTruthy();
  });
});
