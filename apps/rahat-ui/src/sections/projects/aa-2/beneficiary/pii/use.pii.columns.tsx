import { ColumnDef } from '@tanstack/react-table';
import { useTranslations } from 'next-intl';
import { usePhoneFormat } from 'apps/rahat-ui/src/utils/i18n/phone';
import { getAttribute } from './pii.config';
import { useShowPii } from './use.show.pii';
import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';

/** Name and phone columns; empty when the project setting hides them. */
export function useBeneficiaryPiiColumns(
  getBeneficiary: (row: any) => unknown = (row) => row,
): ColumnDef<any>[] {
  const tg = useTranslations('GLOBAL');
  const formatPhone = usePhoneFormat();
  const showPii = useShowPii();

  if (!showPii) return [];

  const headers = { name: tg('NAME'), phone: tg('PHONE_NUMBER') };

  return (['name', 'phone'] as const).map((attribute) => ({
    id: attribute,
    header: headers[attribute],
    cell: ({ row }) => {
      const value = getAttribute(getBeneficiary(row.original), attribute);
      if (value === undefined) return tg('N_A');
      const text =
        attribute === 'phone' ? formatPhone(String(value)) : String(value);
      return <TruncatedCell text={text} maxLength={20} />;
    },
  }));
}
