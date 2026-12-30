import { render, screen } from '@testing-library/react';
import { UUID } from 'crypto';
import mockMessages from '../../../../../../messages/en.json';
import AllocationFormulaCard from './allocation.formula.card';

const mockFormula = jest.fn();
jest.mock('@rahat-ui/query', () => ({
  useAllocationFormula: () => mockFormula(),
}));
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    (mockMessages.AA_PROJECT as Record<string, unknown>)[key],
}));
jest.mock(
  'apps/rahat-ui/src/utils/i18n/number',
  () => ({
    useNumberFormat: () => (value: number) => value.toLocaleString('en-US'),
  }),
  { virtual: true },
);

const show = (formula: object) => {
  mockFormula.mockReturnValue({ isReady: true, ...formula });
  return render(<AllocationFormulaCard projectUUID={'p-1' as UUID} />);
};
const calculation = () => screen.getByTestId('allocation-formula').textContent;
const applied = () =>
  screen.queryByTestId('allocation-formula-applied')?.textContent;

const settings = {
  type: 'family_size',
  base_amount: 5000,
  base_family_members: 4,
  extra_per_member: 500,
  extra_amount: 200,
};

describe('AllocationFormulaCard', () => {
  it('shows the household formula with the project values', () => {
    show({ isFamilySize: true, settings });
    expect(screen.getByText('Dynamic by household size')).toBeTruthy();
    expect(calculation()).toBe(
      'Base amount + (Household members − Base members) × Extra per additional member + Extra amount',
    );
    expect(applied()).toContain('5,000 + (Household members − 4) × 500 + 200');
  });

  it('leaves out an extra amount of 0', () => {
    show({ isFamilySize: true, settings: { ...settings, extra_amount: 0 } });
    expect(calculation()).not.toContain('Extra amount');
    expect(applied()).toMatch(/× 500$/);
  });

  it('shows no values when the settings are incomplete', () => {
    show({ isFamilySize: true, settings: { type: 'family_size' } });
    expect(calculation()).toContain('Base amount + (Household members');
    expect(applied()).toBeUndefined();
  });

  it('shows the equal split formula', () => {
    show({ isFamilySize: false, settings: undefined });
    expect(screen.getByText('Equal split')).toBeTruthy();
    expect(calculation()).toBe(
      'Token Amount Per Beneficiary × Total Beneficiaries',
    );
    expect(applied()).toBeUndefined();
  });

  it('shows nothing until the type is known', () => {
    const { container } = show({ isReady: false, isFamilySize: false });
    expect(container.firstChild).toBeNull();
  });
});
