import { Profiler } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import mockMessages from '../../../../../../messages/en.json';
import AssignFundsForm, { FundDraft } from './assign.funds.form';

const mockAction = jest.fn();
const mockSetAssignedFundData = jest.fn();

// The settings and groups hooks are the real ones; only the server is faked.
jest.mock('@rahat-ui/query', () => ({
  ...jest.requireActual('libs/query/src/lib/aa/groups/groups.service'),
  useFundAssignmentStore: (select: (state: object) => unknown) =>
    select({
      assignedFundData: {},
      setAssignedFundData: mockSetAssignedFundData,
    }),
  useValidateTokenAssignment: () => ({ mutateAsync: async () => ({}) }),
}));
jest.mock('libs/query/src/lib/projects', () => ({
  useProjectAction: () => ({ mutateAsync: mockAction, reset: jest.fn() }),
}));
jest.mock('libs/query/src/lib/beneficiary/beneficiary-groups.store', () => ({
  useBeneficiaryGroupsStore: () => ({ setBeneficiaryGroups: jest.fn() }),
}));
jest.mock('apps/rahat-ui/src/hooks/aa/utils', () => ({
  useProjectBalance: () => 100000,
}));
jest.mock('apps/rahat-ui/src/utils/i18n/number', () => ({
  useNumberFormat: () => (value: number) => String(value),
}));
jest.mock('apps/rahat-ui/src/common/search.dropdown', () => ({
  __esModule: true,
  default: ({ options, onSelect, selectedLabel }: any) => (
    <>
      <output>{selectedLabel}</output>
      {options.map(({ label, data }: any) => (
        <button key={label} type="button" onClick={() => onSelect(data)}>
          {label}
        </button>
      ))}
    </>
  ),
}));
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    (mockMessages.AA_PROJECT as Record<string, unknown>)[key] ?? key,
}));
jest.mock('next/navigation', () => ({ useParams: () => ({ id: 'p-1' }) }));

const GROUP = { uuid: 'g-1', name: 'Ward 4', _count: { beneficiaries: 10 } };
const loading = () => new Promise(() => undefined);
// Not inside act(): that waits for rendering to stop, so a loop would hang it.
const pause = () => new Promise((done) => setTimeout(done, 100));

/** A project whose settings have no ALLOCATION_FORMULA_SETTINGS. */
const show = (groups: () => Promise<unknown>, draft?: FundDraft) => {
  mockAction.mockImplementation(({ data }) =>
    data.action === 'settings.list'
      ? Promise.resolve({ data: [{ name: 'PROJECT_NAV_CONFIG', value: {} }] })
      : groups(),
  );
  const onRender = jest.fn();
  const handleStepChange = jest.fn();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <Profiler id="form" onRender={onRender}>
        <AssignFundsForm handleStepChange={handleStepChange} draft={draft} />
      </Profiler>
    </QueryClientProvider>,
  );
  /** An endless loop keeps rendering with nothing left to load. */
  const expectNoMoreRenders = async () => {
    await pause();
    const count = onRender.mock.calls.length;
    await pause();
    expect(onRender).toHaveBeenCalledTimes(count);
  };
  return { handleStepChange, expectNoMoreRenders };
};

describe('AssignFundsForm without ALLOCATION_FORMULA_SETTINGS', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does not render endlessly while the groups are loading', async () => {
    const { expectNoMoreRenders } = show(loading);
    expect(await screen.findByText('Equal split')).toBeTruthy();
    await expectNoMoreRenders();
  });

  it('does not render endlessly when the groups fail to load', async () => {
    const { expectNoMoreRenders } = show(() =>
      Promise.reject(new Error('failed')),
    );
    expect(await screen.findByText('Equal split')).toBeTruthy();
    await expectNoMoreRenders();
  });

  it('gives every beneficiary the entered amount', async () => {
    const { handleStepChange } = show(() =>
      Promise.resolve({ response: { data: [GROUP] } }),
    );
    fireEvent.click(await screen.findByText('Ward 4'));
    fireEvent.change(screen.getByPlaceholderText('Write token title'), {
      target: { value: 'Flood fund' },
    });
    fireEvent.change(screen.getByPlaceholderText('Write token amount'), {
      target: { value: '500' },
    });
    expect(await screen.findByDisplayValue('5000')).toBeTruthy();

    fireEvent.click(screen.getByText('Confirm'));
    await waitFor(() => expect(handleStepChange).toHaveBeenCalledWith(1));
    expect(
      mockSetAssignedFundData.mock.calls[0][0].reserveTokenPayload,
    ).toEqual({
      beneficiaryGroupId: 'g-1',
      beneficiaryName: 'Ward 4',
      title: 'Flood fund',
      numberOfTokens: 5000,
      tokenAmountPerBenef: 500,
    });
  });
});

describe('AssignFundsForm with a saved draft', () => {
  const DRAFT = {
    title: 'Saved fund',
    beneficiaryGroupId: 'g-1',
    tokenAmountPerBenef: 700,
    totalTokenAmount: 7000,
  };
  const selectedGroup = () => screen.getByRole('status').textContent;
  const titleInput = () =>
    screen.getByPlaceholderText<HTMLInputElement>('Write token title');

  it('restores the group once the groups have loaded', async () => {
    show(() => Promise.resolve({ response: { data: [GROUP] } }), DRAFT);
    await waitFor(() => expect(selectedGroup()).toBe('Ward 4'));
    expect(titleInput().value).toBe('Saved fund');
    expect(screen.getByDisplayValue('700')).toBeTruthy();
    expect(await screen.findByDisplayValue('7000')).toBeTruthy();
  });

  it('keeps what was typed while the groups were loading', async () => {
    let finishLoading: (value: unknown) => void = () => undefined;
    show(() => new Promise((resolve) => (finishLoading = resolve)), DRAFT);
    expect(titleInput().value).toBe('Saved fund');
    fireEvent.change(titleInput(), { target: { value: 'New title' } });

    finishLoading({ response: { data: [GROUP] } });
    await waitFor(() => expect(selectedGroup()).toBe('Ward 4'));
    expect(titleInput().value).toBe('New title');
  });

  it('leaves the group empty when it can no longer be chosen', async () => {
    const other = { ...GROUP, uuid: 'g-2', name: 'Ward 5' };
    show(() => Promise.resolve({ response: { data: [other] } }), DRAFT);
    expect(await screen.findByText('Ward 5')).toBeTruthy();
    expect(selectedGroup()).toBe('');
    expect(titleInput().value).toBe('Saved fund');
  });
});
