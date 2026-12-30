'use client';

import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { UUID } from 'crypto';
import { useTranslations } from 'next-intl';
import { SettingDataType, useAAProjectSettingsList } from '@rahat-ui/query';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';
import { Switch } from '@rahat-ui/shadcn/src/components/ui/switch';
import {
  BENEFICIARY_PII_CONFIG,
  isPiiVisible,
} from '../../beneficiary/pii/pii.config';

type IProps = {
  submitRef?: MutableRefObject<
    (() => { name: string; value: unknown } | null) | null
  >;
};

export default function BeneficiaryPiiConfigEditor({ submitRef }: IProps) {
  const t = useTranslations('AA_PROJECT');
  const g = useTranslations('GLOBAL');
  const { id } = useParams();

  const { data: settings, isLoading } = useAAProjectSettingsList(id as UUID);
  const currentSetting = settings?.find(
    (s: any) => s.name === BENEFICIARY_PII_CONFIG,
  );

  const [showPii, setShowPii] = useState(false);
  const initialRef = useRef(false);

  useEffect(() => {
    initialRef.current = isPiiVisible(currentSetting?.value);
    setShowPii(initialRef.current);
  }, [currentSetting]);

  const handleSubmit = () => {
    // Only submit when changed, so saving other editors leaves this alone.
    if (showPii === initialRef.current) return null;

    return {
      name: BENEFICIARY_PII_CONFIG,
      value: { showPii },
      dataType: SettingDataType.OBJECT,
    };
  };

  useEffect(() => {
    if (submitRef) submitRef.current = handleSubmit;
  });

  if (isLoading) {
    return (
      <div className="p-4 text-sm text-muted-foreground">{g('LOADING')}</div>
    );
  }

  return (
    <div className="rounded border bg-white p-4">
      <div className="mb-3">
        <h2 className="text-sm font-semibold">
          {t('BENEFICIARY_PERSONAL_DATA')}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t('CHOOSE_WHETHER_BENEFICIARY_PERSONAL_DATA_IS_SHOWN')}
        </p>
      </div>

      <div className="flex items-center space-x-2">
        <Switch
          id="beneficiary-show-pii"
          checked={showPii}
          onCheckedChange={setShowPii}
        />
        <Label htmlFor="beneficiary-show-pii">{t('SHOW_PERSONAL_DATA')}</Label>
      </div>
    </div>
  );
}
