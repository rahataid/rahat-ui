import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Copy, CopyCheck, User } from 'lucide-react';
import useCopy from 'apps/rahat-ui/src/hooks/useCopy';
import { DataItem } from 'apps/rahat-ui/src/common';
import { useInkindDetails, useTokenDetails } from '@rahat-ui/query';
import { useTranslations } from 'next-intl';
import { useNumberFormat, useLabelDigits } from 'apps/rahat-ui/src/utils/i18n/number';
import { usePhoneFormat } from 'apps/rahat-ui/src/utils/i18n/phone';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';
import { useParams } from 'next/navigation';
import { UUID } from 'crypto';
import InkindDetails from './beneficiary.inkind.details';
import { getAttribute, getExtraFields } from './pii/pii.config';
import { useShowPii } from './pii/use.show.pii';
import CopyTooltip from 'apps/rahat-ui/src/common/copyTooltip';
import { TruncatedCell } from 'apps/rahat-ui/src/sections/projects/aa-2/stakeholders/component/TruncatedCell';

type IProps = {
  beneficiary: any;
};
interface InKindItem {
  inkindName: string;
  availableAmount: number;
  assignedAmount?: number;
  inkindType: string;
  redeemedAmount: number;
  status: string;
}
const BeneficiaryInfo = ({ beneficiary }: IProps) => {
  const params = useParams();
  const projectId = params.id as UUID;
  const beneficiaryId = params.uuid as UUID;
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');
  const formatNum = useNumberFormat();
  const formatDigits = useLabelDigits();
  const formatPhone = usePhoneFormat();
  const { clickToCopy, copyAction } = useCopy();
  const [viewMore, setViewMore] = useState(false);
  const showPii = useShowPii();

  const bankAccount = beneficiary?.projectData?.bankAccount;

  const { data: tokenData, isPending } = useTokenDetails({
    projectUUID: projectId,
    beneficiaryUUID: beneficiaryId,
  });

  const { data: inKindData, isPending: isInKindPending } = useInkindDetails({
    projectUUID: projectId,
    beneficiaryUUID: beneficiaryId,
  });

  const filteredInkinds = useMemo(
    () =>
      (inKindData?.inkinds || []).filter(
        (item: InKindItem) =>
          item.inkindType === 'PRE_DEFINED' ||
          (item.inkindType === 'WALK_IN' && item.redeemedAmount > 0),
      ),
    [inKindData?.inkinds],
  );

  const latestAssigned = tokenData?.latestAssignedToken;
  const hasTokenData = !!(
    tokenData?.assignedToken ||
    tokenData?.redemmedToken ||
    latestAssigned
  );
  const showBorder = filteredInkinds.length > 0;
  const formatEnumValue = (value?: string) =>
    translateValue(tg, value, { fallbackStyle: 'raw' });

  // With personal data off, the page reads the same fields as it always has.
  const age = showPii
    ? getAttribute(beneficiary, 'age')
    : beneficiary?.extras?.age;
  const phone = showPii
    ? getAttribute(beneficiary, 'phone')
    : beneficiary?.extras?.phone;
  const extraFields = showPii ? getExtraFields(beneficiary) : [];

  // Long values are cut off; hover shows the rest and the icon copies it.
  const truncate = (text: string, key: string) =>
    text.length > 24 ? (
      <span className="flex items-center gap-2">
        <TruncatedCell text={text} maxLength={24} />
        <CopyTooltip value={text} uniqueKey={key} />
      </span>
    ) : (
      text
    );

  const formatExtra = (value: string | number | boolean) => {
    if (typeof value === 'boolean') return value ? tg('YES') : tg('NO');
    return formatDigits(
      translateValue(tg, value, { fallbackStyle: 'raw', silent: true }),
    );
  };

  return (
    <>
      <div className="flex items-center">
        <div className="h-24 w-24 rounded-md bg-gray-700 flex justify-center items-center">
          <User color="white" />
        </div>

        <div className="flex flex-col ml-6">
          <div className="flex items-center">
            <div className="text-lg text-muted-foreground truncate w-48 overflow-hidden mr-2">
              {beneficiary?.walletAddress || tg('N_A')}
            </div>
            <button
              onClick={() => clickToCopy(beneficiary?.walletAddress || '', 1)}
              className="ml-2 text-sm text-gray-500"
            >
              {copyAction === 1 ? <CopyCheck /> : <Copy />}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 py-4">
        {showPii && (
          <DataItem
            label={tg('NAME')}
            value={truncate(
              String(getAttribute(beneficiary, 'name') ?? tg('N_A')),
              'name',
            )}
          />
        )}
        <DataItem
          label={tg('ESTIMATED_AGE')}
          value={age ? formatNum(age) : tg('N_A')}
        />
        <DataItem
          label={tg('GENDER')}
          value={formatEnumValue(beneficiary?.projectData?.gender) || tg('N_A')}
        />
        <DataItem
          label={tg('PHONE_NUMBER')}
          value={formatPhone(phone ? String(phone) : '') || tg('N_A')}
        />
        <div>
          <h1 className="text-lg text-black">{tg('ADDRESS')}</h1>
          <div className=" text-sm text-muted-foreground font-medium flex gap-1 capitalize">
            <p>{beneficiary?.projectData?.location || ''}</p>
            {beneficiary?.extras?.ward_no && (
              <p>{t('WARD')} {t('NO')} - {formatDigits(beneficiary.extras.ward_no)}</p>
            )}
            <p>
              {!beneficiary?.extras?.location &&
                !beneficiary?.projectData?.location &&
                !beneficiary?.extras?.ward_no &&
                tg('N_A')}
            </p>
          </div>
        </div>
        <DataItem
          label={tg('BANKING_STATUS')}
          value={formatEnumValue(beneficiary?.projectData?.bankedStatus)}
          isBadge
        />
        <DataItem
          label={t('PHONE_TYPE')}
          value={formatEnumValue(beneficiary?.projectData?.phoneStatus)}
          isBadge
        />
        <DataItem
          label={t('INTERNET_TYPE')}
          value={formatEnumValue(beneficiary?.projectData?.internetStatus)}
          isBadge
        />
        {extraFields.map((field) => (
          <DataItem
            key={field.key}
            label={field.label}
            value={truncate(formatExtra(field.value), field.key)}
          />
        ))}
      </div>
      {bankAccount && (
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{tg('BANK_ACCOUNT_DETAILS')}</h2>

          <button
            type="button"
            onClick={() => setViewMore((prev) => !prev)}
            className="inline-flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700"
          >
            {viewMore ? tg('VIEW_LESS') : tg('VIEW_MORE')}
            {viewMore ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      )}

      {viewMore && bankAccount && (
        <div className="grid grid-cols-3 gap-6 mb-6">
          <DataItem label={tg('BANK_NAME')} value={bankAccount?.bankName || tg('N_A')} />
          <DataItem
            label={tg('ACCOUNT_NAME')}
            value={bankAccount?.accountName || tg('N_A')}
          />
          <DataItem
            label={tg('ACCOUNT_NUMBER')}
            value={
              bankAccount?.accountNumber
                ? formatDigits(bankAccount.accountNumber)
                : tg('N_A')
            }
          />
        </div>
      )}
      <div
        className={`p-4 h-full w-full max-w-2xl bg-white ${
          showBorder ? 'border rounded-xl shadow-sm' : ''
        }`}
      >
        {isPending ? (
          <>
            <div className="animate-pulse flex gap-4 mb-6">
              <div className="flex-1 bg-gray-200 rounded-xl p-4 text-center">
                <div className="h-6 bg-gray-300 rounded w-1/2 mx-auto mb-2"></div>
                <div className="h-4 bg-gray-300 rounded w-1/3 mx-auto"></div>
              </div>

              <div className="flex-1 bg-gray-200 rounded-xl p-4 text-center">
                <div className="h-6 bg-gray-300 rounded w-1/2 mx-auto mb-2"></div>
                <div className="h-4 bg-gray-300 rounded w-1/3 mx-auto"></div>
              </div>
            </div>
            <div className="flex-1 bg-gray-200 rounded-xl p-4 text-center">
              <div className="h-6 bg-gray-300 rounded w-1/2 mx-auto mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-1/3 mx-auto"></div>
            </div>
          </>
        ) : hasTokenData ? (
          <div className="flex gap-4 mb-6">
            <div className="flex-1 bg-gray-100 rounded-xl p-2 text-center">
              <p className="text-sm text-gray-500">{t('ASSIGNED')}</p>
              <h3 className="text-xl font-bold">
                {formatNum(tokenData?.assignedToken)} {t('TOKENS')}
              </h3>
              <p className="text-gray-600">{t('CURRENCY_NPR')} {formatNum(tokenData?.assignedToken)}</p>
            </div>
            {latestAssigned != null && (
              <div className="flex-1 bg-gray-100 rounded-xl p-2 text-center">
                <p className="text-sm text-gray-500">{t('LATEST_ASSIGNED')}</p>
                <h3 className="text-xl font-bold">
                  {formatNum(latestAssigned)} {t('TOKENS')}
                </h3>
                <p className="text-gray-600">{t('CURRENCY_NPR')} {formatNum(latestAssigned)}</p>
              </div>
            )}
            <div className="flex-1 bg-gray-100 rounded-xl p-2 text-center">
              <p className="text-sm text-gray-500">{t('REDEEMED')}</p>
              <h3 className="text-xl font-bold">
                {formatNum(tokenData?.redemmedToken)} {t('TOKENS')}
              </h3>
              <p className="text-gray-600">{t('CURRENCY_NPR')} {formatNum(tokenData?.redemmedToken)}</p>
            </div>
          </div>
        ) : null}

        {filteredInkinds.length > 0 && (
          <InkindDetails filteredInkinds={filteredInkinds} />
        )}
      </div>
    </>
  );
};

export default BeneficiaryInfo;
