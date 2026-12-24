import { ColumnDef } from '@tanstack/react-table';
import { useTranslations } from 'next-intl';
import { useLabelDigits } from 'apps/rahat-ui/src/utils/i18n/number';
import { usePhoneFormat } from 'apps/rahat-ui/src/utils/i18n/phone';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';
import { Attribute, getAttribute } from './pii.config';
import { useShowPii } from './use.show.pii';
import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';

export function useBeneficiaryAttributeColumns(
  attributes: Attribute[],
  getBeneficiary: (row: any) => unknown = (row) => row,
): ColumnDef<any>[] {
  const tg = useTranslations('GLOBAL');
  const formatPhone = usePhoneFormat();
  const formatDigits = useLabelDigits();

  const headers: Partial<Record<Attribute, string>> = {
    name: tg('NAME'),
    phone: tg('PHONE_NUMBER'),
  };

  const format = (attribute: Attribute, value?: string | number) => {
    if (value === undefined) return tg('N_A');
    if (attribute === 'name' || attribute === 'phone') {
      const text =
        attribute === 'phone' ? formatPhone(String(value)) : String(value);
      return <TruncatedCell text={text} maxLength={20} />;
    }
    return translateValue(tg, value, { fallbackStyle: 'raw' });
  };

  return attributes.map((attribute) => ({
    id: attribute,
    header: headers[attribute] ?? attribute,
    cell: ({ row }) => (
      <div>
        {format(
          attribute,
          getAttribute(getBeneficiary(row.original), attribute),
        )}
      </div>
    ),
  }));
}

/** Personal data columns; empty when the project setting hides them. */
export function useBeneficiaryPiiColumns(
  getBeneficiary?: (row: any) => unknown,
  attributes: Attribute[] = ['name', 'phone'],
): ColumnDef<any>[] {
  const showPii = useShowPii();
  const columns = useBeneficiaryAttributeColumns(attributes, getBeneficiary);
  return showPii ? columns : [];
}
