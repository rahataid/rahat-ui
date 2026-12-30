import { fireEvent, render, screen } from '@testing-library/react';
import ProjectInfoView from './projectInfo.view';

const mockMutate = jest.fn();
let mockTab: string | null = null;
let mockType = 'aa';

// Each stub editor shows its name and reports one changed setting.
function mockEditor(name: string) {
  return {
    __esModule: true,
    default: ({ submitRef }: any) => {
      submitRef.current = () => ({ name, value: 1 });
      return <div data-testid="editor">{name}</div>;
    },
  };
}

jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'p-1' }),
  useSearchParams: () => ({ get: () => mockTab }),
}));
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
jest.mock('@rahat-ui/query', () => ({
  useProject: () => ({ data: { data: { name: 'Flood', type: mockType } } }),
  useAAProjectSettingsUpdateValues: () => ({
    mutate: mockMutate,
    isPending: false,
  }),
}));
jest.mock('apps/rahat-ui/src/common', () => ({
  Heading: ({ title }: any) => <h1>{title}</h1>,
  IconLabelBtn: ({ name, handleClick }: any) => (
    <button onClick={handleClick}>{name}</button>
  ),
}));
jest.mock('apps/rahat-ui/src/components/can', () => ({
  Can: ({ children }: any) => children,
}));
jest.mock('./editProject', () => () => <div>PROJECT_INFO_FORM</div>);

jest.mock('./aa-2/settings/friendly/project-nav-config.editor', () =>
  mockEditor('NAV'),
);
jest.mock('./aa-2/settings/friendly/forecast-tab-config.editor', () =>
  mockEditor('FORECAST'),
);
jest.mock('./aa-2/settings/friendly/trigger-tab-config.editor', () =>
  mockEditor('TRIGGER'),
);
jest.mock('./aa-2/settings/friendly/disbursement-methods.editor', () =>
  mockEditor('DISBURSEMENT'),
);
jest.mock('./aa-2/settings/friendly/fundmanagement-tab-config.editor', () =>
  mockEditor('FUND'),
);
jest.mock('./aa-2/settings/friendly/payout-type-config.editor', () =>
  mockEditor('PAYOUT'),
);
jest.mock('./aa-2/settings/friendly/dashboard-tab-config', () =>
  mockEditor('DASHBOARD'),
);
jest.mock('./aa-2/settings/friendly/approval-flow.editor', () =>
  mockEditor('APPROVAL'),
);
jest.mock('./aa-2/settings/friendly/beneficiary-pii-config.editor', () =>
  mockEditor('PII'),
);

const editors = () =>
  screen.queryAllByTestId('editor').map((editor) => editor.textContent);

describe('project info tabs', () => {
  beforeEach(() => {
    mockMutate.mockClear();
    mockTab = null;
    mockType = 'aa';
  });

  it('shows the approval flow and beneficiary data under Additional Setting', () => {
    mockTab = 'additionalSetting';
    render(<ProjectInfoView />);
    expect(editors()).toEqual(['APPROVAL', 'PII']);
  });

  it('keeps the other settings under Project Setting', () => {
    mockTab = 'projectSetting';
    render(<ProjectInfoView />);
    expect(editors()).toEqual([
      'NAV',
      'FORECAST',
      'TRIGGER',
      'DISBURSEMENT',
      'FUND',
      'PAYOUT',
      'DASHBOARD',
    ]);
  });

  it('saves only the settings of the open tab', () => {
    mockTab = 'additionalSetting';
    render(<ProjectInfoView />);
    fireEvent.click(screen.getByRole('button', { name: 'UPDATE_SETTING' }));
    fireEvent.click(screen.getByRole('button', { name: 'CONFIRM' }));
    expect(mockMutate).toHaveBeenCalledTimes(1);
    expect(mockMutate.mock.calls[0][0]).toEqual({
      projectUUID: 'p-1',
      settings: [
        { name: 'APPROVAL', value: 1 },
        { name: 'PII', value: 1 },
      ],
    });
  });

  it('shows only Project Info for other project types', () => {
    mockType = 'el';
    render(<ProjectInfoView />);
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'PROJECT_INFO',
    ]);
  });
});
