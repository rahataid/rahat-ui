import { ColumnDef } from '@tanstack/react-table';
import { useTranslations } from 'next-intl';
import { useLabelDigits } from 'apps/rahat-ui/src/utils/i18n/number';
import { usePhoneFormat } from 'apps/rahat-ui/src/utils/i18n/phone';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';
import { Attribute, getAttribute } from './pii.config';

export function useBeneficiaryAttributeColumns(
  attributes: Attribute[],
  getBeneficiary: (row: any) => unknown = (row) => row,
): ColumnDef<any>[] {
  const tg = useTranslations('GLOBAL');
  const formatPhone = usePhoneFormat();
  const formatDigits = useLabelDigits();

  const headers: Partial<Record<Attribute, string>> = {
    name: tg('NAME'),
    age: tg('ESTIMATED_AGE'),
    gender: tg('GENDER'),
    phone: tg('PHONE_NUMBER'),
  };

  const format = (attribute: Attribute, value?: string | number) => {
    if (value === undefined) return tg('N_A');
    if (attribute === 'name') return String(value);
    if (attribute === 'phone') return formatPhone(String(value));
    if (attribute === 'age') return formatDigits(value);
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
