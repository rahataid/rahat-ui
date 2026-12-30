import { act, renderHook, waitFor } from '@testing-library/react';
import { useUnsavedChanges } from './useUnsavedChanges';

const mockRouter: { push: (href: string) => void; back: () => void } = {
  push: (href) => window.history.pushState(null, '', href),
  back: () => window.history.back(),
};
jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/add',
}));

// Long enough for jsdom to run a queued history.back() and its popstate
const settle = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)));

const onConfirm = jest.fn();
const onDiscard = jest.fn();

/** Opens the page from a list, then makes a change on it. */
const openWithChanges = () => {
  window.history.pushState(null, '', '/list');
  window.history.pushState(null, '', '/add');
  const hook = renderHook(
    ({ hasUnsavedChanges }) =>
      useUnsavedChanges({ hasUnsavedChanges, onConfirm, onDiscard }),
    { initialProps: { hasUnsavedChanges: false } },
  );
  hook.rerender({ hasUnsavedChanges: true });
  return hook;
};

describe('useUnsavedChanges', () => {
  beforeEach(() => jest.clearAllMocks());

  describe.each([
    ['Cancel on the page', () => mockRouter.back()],
    ['the browser back button', () => window.history.back()],
  ])('leaving with %s', (_, leave) => {
    it.each([
      ['handleConfirmLeave', onConfirm],
      ['handleDiscardLeave', onDiscard],
    ] as const)(
      '%s returns to the previous page',
      async (handler, callback) => {
        const { result } = openWithChanges();

        act(leave);
        await waitFor(() => expect(result.current.showDialog).toBe(true));
        expect(window.location.pathname).toBe('/add');

        // The dialog's action button also closes it, which cancels
        act(() => {
          result.current[handler]();
          result.current.handleCancelLeave();
        });
        await settle();

        expect(result.current.showDialog).toBe(false);
        expect(window.location.pathname).toBe('/list');
        expect(callback).toHaveBeenCalledTimes(1);
      },
    );
  });

  it('stays on the page after cancelling and asks again next time', async () => {
    const { result } = openWithChanges();

    act(() => mockRouter.back());
    act(() => result.current.handleCancelLeave());
    await settle();
    expect(result.current.showDialog).toBe(false);
    expect(window.location.pathname).toBe('/add');

    act(() => mockRouter.back());
    expect(result.current.showDialog).toBe(true);
  });

  it('goes back at once when the changes are gone', async () => {
    const { result, rerender } = openWithChanges();
    rerender({ hasUnsavedChanges: false });
    rerender({ hasUnsavedChanges: true });
    rerender({ hasUnsavedChanges: false });

    act(() => mockRouter.back());
    await settle();

    expect(result.current.showDialog).toBe(false);
    expect(window.location.pathname).toBe('/list');
  });

  it('opens the requested page when leaving by link', () => {
    const { result } = openWithChanges();

    act(() => mockRouter.push('/other'));
    expect(result.current.showDialog).toBe(true);
    act(() => result.current.handleConfirmLeave());

    expect(result.current.showDialog).toBe(false);
    expect(window.location.pathname).toBe('/other');
  });
});
