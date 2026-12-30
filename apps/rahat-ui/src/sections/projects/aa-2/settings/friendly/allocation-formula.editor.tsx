'use client';

import { MutableRefObject, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { UUID } from 'crypto';
import { useTranslations } from 'next-intl';
import { SettingDataType, useAAProjectSettingsList } from '@rahat-ui/query';
import { Input } from '@rahat-ui/shadcn/src/components/ui/input';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@rahat-ui/shadcn/src/components/ui/select';

const SETTING_NAME = 'ALLOCATION_FORMULA_SETTINGS';

// The formulas AA implements (apps/aa/src/allocation/formulas.ts)
const TYPES = [
  { type: 'equal', labelKey: 'ALLOCATION_TYPE_EQUAL' },
  { type: 'family_size', labelKey: 'ALLOCATION_TYPE_FAMILY_SIZE' },
];

const FIELDS = [
  { key: 'base_amount', labelKey: 'ALLOCATION_BASE_AMOUNT' },
  { key: 'base_family_members', labelKey: 'ALLOCATION_BASE_FAMILY_MEMBERS' },
  { key: 'extra_per_member', labelKey: 'ALLOCATION_EXTRA_PER_MEMBER' },
  { key: 'extra_amount', labelKey: 'ALLOCATION_EXTRA_AMOUNT' },
] as const;

type Draft = Record<'type' | (typeof FIELDS)[number]['key'], string>;

type IProps = {
  submitRef?: MutableRefObject<
    (() => { name: string; value: unknown } | null) | null
  >;
};

const toDraft = (value: Record<string, unknown> | undefined): Draft => ({
  // AA treats a project without the setting as equal
  type: String(value?.['type'] ?? 'equal'),
  base_amount: String(value?.['base_amount'] ?? ''),
  base_family_members: String(value?.['base_family_members'] ?? ''),
  extra_per_member: String(value?.['extra_per_member'] ?? ''),
  extra_amount: String(value?.['extra_amount'] ?? 0),
});

export default function AllocationFormulaEditor({ submitRef }: IProps) {
  const t = useTranslations('AA_PROJECT');
  const g = useTranslations('GLOBAL');
  const { id } = useParams();
  const projectUUID = id as UUID;

  const { data, isLoading } = useAAProjectSettingsList(projectUUID);
  const list = data as { name: string; value: any }[] | undefined;
  // A string, so a refetch of the same value doesn't discard unsaved edits
  const saved = JSON.stringify(
    list?.find((setting) => setting.name === SETTING_NAME)?.value ?? null,
  );

  const [draft, setDraft] = useState<Draft>(() => toDraft(undefined));

  useEffect(() => {
    setDraft(toDraft(JSON.parse(saved) ?? undefined));
  }, [saved]);

  const isFamilySize = draft.type === 'family_size';
  const isChanged =
    JSON.stringify(draft) !==
    JSON.stringify(toDraft(JSON.parse(saved) ?? undefined));

  const isWhole = (text: string) =>
    text.trim() !== '' && Number.isInteger(Number(text)) && Number(text) >= 0;

  const issue = !isFamilySize
    ? undefined
    : !FIELDS.every(({ key }) => isWhole(draft[key]))
    ? t('ALLOCATION_WHOLE_NUMBERS_REQUIRED')
    : Number(draft.base_amount) + Number(draft.extra_amount) <= 0
    ? t('ALLOCATION_AMOUNT_REQUIRED')
    : undefined;

  const handleSubmit = () => {
    // Without the saved value we can't tell a change from an overwrite
    if (!list || !isChanged) return null;
    if (issue) throw new Error(issue);
    return {
      name: SETTING_NAME,
      value: isFamilySize
        ? {
            type: draft.type,
            ...Object.fromEntries(
              FIELDS.map(({ key }) => [key, Number(draft[key])]),
            ),
          }
        : { type: draft.type },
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
    <div className="rounded border bg-white p-4 space-y-4">
      <div>
        <h2 className="text-sm font-semibold">
          {t('ALLOCATION_FORMULA_TITLE')}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t('ALLOCATION_FORMULA_DESCRIPTION')}
        </p>
      </div>

      {!list ? (
        <p className="text-sm text-red-600">
          {t('ALLOCATION_SETTINGS_LOAD_FAILED')}
        </p>
      ) : (
        <>
          <Select
            value={draft.type}
            onValueChange={(type) => setDraft((prev) => ({ ...prev, type }))}
          >
            <SelectTrigger
              className="max-w-xs"
              aria-label={t('ALLOCATION_FORMULA_TITLE')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPES.map(({ type, labelKey }) => (
                <SelectItem key={type} value={type}>
                  {t(labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {!TYPES.some(({ type }) => type === draft.type) && (
            <p className="text-sm text-red-600">
              {t('UNKNOWN_ALLOCATION_FORMULA')}
            </p>
          )}

          {isFamilySize && (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {FIELDS.map(({ key, labelKey }) => (
                  <div key={key} className="space-y-1">
                    <Label htmlFor={`allocation-${key}`}>{t(labelKey)}</Label>
                    <Input
                      id={`allocation-${key}`}
                      type="number"
                      min={0}
                      step={1}
                      value={draft[key]}
                      onChange={(event) =>
                        setDraft((prev) => ({
                          ...prev,
                          [key]: event.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                {t('ALLOCATION_FORMULA_HINT')}
              </p>
            </>
          )}
          {isChanged && issue && (
            <p className="text-sm text-red-600">{issue}</p>
          )}
        </>
      )}
    </div>
  );
}
