import { ColumnDef } from '@tanstack/react-table';
import { useTranslations } from 'next-intl';
import { usePhoneFormat } from 'apps/rahat-ui/src/utils/i18n/phone';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { getAttribute, getFamilySize } from './pii.config';
import { useShowPii } from './use.show.pii';
import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';

/** Name and phone columns; empty when the project setting hides them. */
export function useBeneficiaryPiiColumns(
  getBeneficiary: (row: any) => unknown = (row) => row,
  { withFamilySize = false } = {},
): ColumnDef<any>[] {
  const tg = useTranslations('GLOBAL');
  const t = useTranslations('AA_PROJECT');
  const formatNum = useNumberFormat();
  const formatPhone = usePhoneFormat();
  const showPii = useShowPii();

  if (!showPii) return [];

  const headers = { name: tg('NAME'), phone: tg('PHONE_NUMBER') };

  const columns: ColumnDef<any>[] = (['name', 'phone'] as const).map(
    (attribute) => ({
      id: attribute,
      header: headers[attribute],
      cell: ({ row }) => {
        const value = getAttribute(getBeneficiary(row.original), attribute);
        if (value === undefined) return tg('N_A');
        const text =
          attribute === 'phone' ? formatPhone(String(value)) : String(value);
        return <TruncatedCell text={text} maxLength={20} />;
      },
    }),
  );

  if (withFamilySize) {
    columns.push({
      id: 'familySize',
      header: t('FAMILY_SIZE'),
      cell: ({ row }) => {
        const size = getFamilySize(getBeneficiary(row.original));
        return size === undefined ? tg('N_A') : formatNum(size);
      },
    });
  }

  return columns;
}
