import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import AddAppAuthentication from '../auth-apps/app.authentication.add';
import AddSetting from './add.settings';

const mockPush = jest.fn();
const mockCreate = jest.fn();
let mockIsPending = false;

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
// viem needs TextEncoder, which jsdom does not provide.
jest.mock('viem', () => ({ isAddress: () => true }));
jest.mock('@rahat-ui/query', () => ({
  useAppSettingsCreate: () => ({
    mutateAsync: mockCreate,
    isPending: mockIsPending,
  }),
  useCreateAuthApp: () => ({
    mutateAsync: mockCreate,
    isPending: mockIsPending,
  }),
}));

const pages = [
  {
    name: 'Settings',
    Page: AddSetting,
    path: '/settings',
    inputs: [
      'NAME',
      'COMMA_SEPARATED_KEYS_EG_KEY1_KEY2',
      'EG_CLIENT_ID',
      'VALUE2',
    ],
  },
  {
    name: 'Auth Apps',
    Page: AddAppAuthentication,
    path: '/auth-apps',
    inputs: ['ENTER_APP_NAME', 'ENTER_APP_ADDRESS'],
  },
];

const fillAndSave = async (inputs: string[]) => {
  inputs.forEach((placeholder) =>
    fireEvent.change(screen.getByPlaceholderText(placeholder), {
      target: { value: 'TEST' },
    }),
  );
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'SAVE' }));
  });
  await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
};

describe('Core settings add pages', () => {
  beforeAll(() => {
    // The Radix switches need ResizeObserver, which jsdom does not provide.
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  beforeEach(() => {
    mockPush.mockClear();
    mockCreate.mockReset();
    mockIsPending = false;
  });

  it.each(pages)(
    '$name: Cancel goes back to the list without saving',
    ({ Page, path }) => {
      render(<Page />);
      fireEvent.click(screen.getByRole('button', { name: 'CANCEL' }));
      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith(path);
      expect(mockCreate).not.toHaveBeenCalled();
    },
  );

  it.each(pages)('$name: Cancel is disabled while saving', ({ Page }) => {
    mockIsPending = true;
    render(<Page />);
    expect(
      screen.getByRole('button', { name: 'CANCEL' }).hasAttribute('disabled'),
    ).toBe(true);
  });

  it.each(pages)(
    '$name: Save goes back to the list',
    async ({ Page, path, inputs }) => {
      mockCreate.mockResolvedValue({});
      render(<Page />);
      await fillAndSave(inputs);
      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith(path);
    },
  );

  it.each(pages)(
    '$name: a failed save stays on the form and keeps the input',
    async ({ Page, inputs }) => {
      mockCreate.mockRejectedValue(new Error('failed'));
      render(<Page />);
      await fillAndSave(inputs);
      expect(mockPush).not.toHaveBeenCalled();
      expect(
        (screen.getByPlaceholderText(inputs[0]) as HTMLInputElement).value,
      ).toBe('TEST');
    },
  );
});
