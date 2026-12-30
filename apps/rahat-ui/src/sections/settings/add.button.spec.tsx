import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import ListAppAuthentication from '../auth-apps/list.appAuthentication';
import ListSiteInfo from '../projects/aa-2/siteInfo/siteInfoList';
import ListSetting from './list.settings';
import { useSettingFieldDefinitionNavItems } from './useNavItems';

const mockPush = jest.fn();
let mockCanCreate = true;

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: { name: string }) =>
    values ? `${key} ${values.name}` : key,
}));
jest.mock('../../hooks/useUserGlobalAbilities', () => ({
  useUserGlobalAbilities: () => ({
    ability: { can: () => mockCanCreate },
    isLoading: false,
  }),
}));
jest.mock('@rahat-ui/query', () => ({
  usePagination: () => ({
    pagination: { page: 1, perPage: 10 },
    filters: {},
    setFilters: jest.fn(),
    setPagination: jest.fn(),
  }),
  useRahatSettingList: () => ({ data: { data: [] } }),
  useListAuthApps: () => ({ data: { data: [] } }),
  useSiteInfoList: () => ({ data: undefined, isPending: false }),
}));
jest.mock('./useSettingColumns', () => ({ useSettingTableColumns: () => [] }));
jest.mock('../auth-apps/useAppAuthenticationColumns', () => ({
  useAppAuthenticationColumns: () => [],
}));
jest.mock('../projects/aa-2/siteInfo/siteInfo.columns', () => ({
  useSiteInfoColumns: () => [],
}));
jest.mock('../projects/aa-2/siteInfo/siteInfo.preview', () => () => null);
jest.mock('../../components/customPagination', () => () => null);
jest.mock('../../common', () => ({ DemoTable: () => null }));
jest.mock('apps/rahat-ui/src/common', () => ({ DemoTable: () => null }));
jest.mock('apps/community-tool-ui/src/components/Loader', () => () => null);

const lists = [
  { name: 'Settings', List: ListSetting, path: '/settings/add' },
  { name: 'Auth Apps', List: ListAppAuthentication, path: '/auth-apps/add' },
  { name: 'Site Info', List: ListSiteInfo, path: '/site-info/add' },
];

describe('Add button on the core settings lists', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockCanCreate = true;
  });

  it.each(lists)('$name: opens the add page', ({ List, path }) => {
    render(<List />);
    fireEvent.click(screen.getByRole('button', { name: /^ADD_PLACEHOLDER/ }));
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(path);
  });

  it.each(lists)('$name: is hidden without permission', ({ List }) => {
    mockCanCreate = false;
    render(<List />);
    expect(
      screen.queryByRole('button', { name: /^ADD_PLACEHOLDER/ }),
    ).toBeNull();
  });

  it('leaves no add links in the settings nav', () => {
    const { result } = renderHook(() => useSettingFieldDefinitionNavItems());
    const paths = result.current.flatMap((group) =>
      (group.children ?? []).map((item) => item.path),
    );
    expect(paths).toEqual([
      '/settings',
      '/auth-apps',
      '/project-info',
      '/site-info',
      '/version',
      '/health',
    ]);
  });
});
