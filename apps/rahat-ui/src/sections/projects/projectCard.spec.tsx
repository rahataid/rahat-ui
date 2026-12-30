import { fireEvent, render, screen } from '@testing-library/react';
import { toast } from 'react-toastify';
import ProjectCard from './projectCard';

const mockPush = jest.fn();
let mockCanUpdate = true;

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
jest.mock('react-toastify', () => ({ toast: { warn: jest.fn() } }));
jest.mock('../../hooks/useUserGlobalAbilities', () => ({
  useUserGlobalAbilities: () => ({
    ability: {
      can: (action: string, subject: string) =>
        mockCanUpdate && action === 'update' && subject === 'settings',
    },
    isLoading: false,
  }),
}));
jest.mock('./projectList', () => ({ StatusBadge: () => null }));
jest.mock('./aa-2/stakeholders/component/TruncatedCell', () => ({
  TruncatedCell: () => null,
}));
jest.mock('../../components/tootltip.text', () => ({
  TooltipText: ({ title }: { title: string }) => <span>{title}</span>,
}));

const renderCard = (status = 'ACTIVE') =>
  render(
    <ProjectCard
      address={'p-1' as any}
      title="Flood"
      subTitle=""
      image="/rahat-logo.png"
      badge="AA"
      status={status}
    />,
  );

const openMenu = () =>
  fireEvent.keyDown(screen.getByRole('button', { name: 'OPEN_MENU' }), {
    key: 'Enter',
  });

describe('project card menu', () => {
  beforeAll(() => {
    // The Radix menu needs ResizeObserver, which jsdom does not provide.
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  beforeEach(() => {
    mockPush.mockClear();
    (toast.warn as jest.Mock).mockClear();
    mockCanUpdate = true;
  });

  it('opens the project info settings, not the project', () => {
    renderCard();
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'PROJECT_SETTINGS' }));
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/project-info/p-1');
  });

  it('works for a project that is not ready', () => {
    renderCard('NOT_READY');
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'PROJECT_SETTINGS' }));
    expect(mockPush).toHaveBeenCalledWith('/project-info/p-1');
    expect(toast.warn).not.toHaveBeenCalled();
  });

  it('does not open the project when the menu itself is clicked', () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'OPEN_MENU' }));
    openMenu();
    fireEvent.click(screen.getByRole('menu'));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('is hidden without permission to update settings', () => {
    mockCanUpdate = false;
    renderCard();
    expect(screen.queryByRole('button', { name: 'OPEN_MENU' })).toBeNull();
  });

  it('still opens the project when the card is clicked', () => {
    renderCard();
    fireEvent.click(screen.getByText('Flood'));
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/projects/aa/p-1');
  });
});
