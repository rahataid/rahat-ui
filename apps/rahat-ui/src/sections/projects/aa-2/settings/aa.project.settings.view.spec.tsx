import { fireEvent, render, screen, within } from '@testing-library/react';
import AAProjectSettingsView from './aa.project.settings.view';

let mockTab: string | null = null;
let mockProject: object = {};

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'p-1' }),
  useSearchParams: () => ({ get: () => mockTab }),
}));
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt }: any) => <img src={src} alt={alt} />,
}));
jest.mock('@rahat-ui/query', () => ({ useProject: () => mockProject }));
jest.mock('../../projectList', () => ({
  StatusBadge: ({ status }: any) => <span>{status}</span>,
}));
jest.mock('./categories/categories.view', () => () => <p>CATEGORIES_VIEW</p>);
jest.mock('./aa.phases', () => () => <p>PHASES_VIEW</p>);
jest.mock('./beneficiary-qr/beneficiary-qr.view', () => () => <p>QR_VIEW</p>);
jest.mock('./project-health/project-health.view', () => () => (
  <p>HEALTH_VIEW</p>
));

const show = (project: object = {}) => {
  mockProject = {
    data: {
      data: {
        name: 'Flood Response',
        type: 'aa',
        status: 'ACTIVE',
        ...project,
      },
    },
  };
  return render(<AAProjectSettingsView />);
};
const header = () => within(screen.getByRole('banner'));
const image = () => screen.getByRole('banner').querySelector('img');

describe('AAProjectSettingsView', () => {
  beforeEach(() => {
    mockTab = null;
  });

  it('names the project the settings belong to', () => {
    show();
    expect(header().getByRole('heading').textContent).toBe('PROJECT_SETTINGS');
    expect(header().getByText('Flood Response')).toBeTruthy();
    expect(header().getByText('aa')).toBeTruthy();
    expect(header().getByText('ACTIVE')).toBeTruthy();
    expect(header().getByText('SETTINGS_APPLY_TO_THIS_PROJECT')).toBeTruthy();
  });

  it('shows the project image, or the default one', () => {
    const { unmount } = show({ extras: { project_image: '/flood.png' } });
    expect(image()?.getAttribute('src')).toBe('/flood.png');
    unmount();

    show();
    expect(image()?.getAttribute('src')).toBe('/rahat-logo.png');
  });

  it('shows no project details until they have loaded', () => {
    mockProject = { isLoading: true };
    render(<AAProjectSettingsView />);
    expect(header().getByText('PROJECT_SETTINGS')).toBeTruthy();
    expect(image()).toBeNull();
    expect(screen.getByText('CATEGORIES_VIEW')).toBeTruthy();
  });

  it('opens each section from the menu', () => {
    show();
    expect(screen.getByText('CATEGORIES_VIEW')).toBeTruthy();
    [
      ['PHASES', 'PHASES_VIEW'],
      ['BENEFICIARY_QR', 'QR_VIEW'],
      ['HEALTH', 'HEALTH_VIEW'],
    ].forEach(([name, view]) => {
      fireEvent.mouseDown(screen.getByRole('tab', { name }));
      expect(screen.getByText(view)).toBeTruthy();
    });
    expect(screen.queryByText('CATEGORIES_VIEW')).toBeNull();
  });

  it.each([
    ['phases', 'PHASES_VIEW'],
    ['unknown', 'CATEGORIES_VIEW'],
  ])('opens the section for ?tab=%s', (tab, view) => {
    mockTab = tab;
    show();
    expect(screen.getByText(view)).toBeTruthy();
  });
});
