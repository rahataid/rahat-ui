import { Fragment } from 'react';
import { UUID } from 'crypto';
import { Check, Home, Info, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAllocationFormula } from '@rahat-ui/query';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from 'libs/shadcn/src/components/ui/tooltip';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';

const OPERATOR = /( [+−×] )/;

/** Colours the operators of a formula written as plain text. */
const Formula = ({ text }: { text: string }) => (
  <>
    {text.split(OPERATOR).map((part, index) =>
      OPERATOR.test(part) ? (
        <span key={index} className="font-bold text-blue-600">
          {part}
        </span>
      ) : (
        <Fragment key={index}>{part}</Fragment>
      ),
    )}
  </>
);

export default function AllocationFormulaCard({
  projectUUID,
  className = '',
}: {
  projectUUID: UUID;
  className?: string;
}) {
  const t = useTranslations('AA_PROJECT');
  const formatNum = useNumberFormat();
  const { isReady, isFamilySize, settings } = useAllocationFormula(projectUUID);

  if (!isReady) return null;

  // Mirrors AA (apps/aa/src/allocation/formulas.ts)
  const extraAmount = Number(settings?.['extra_amount'] ?? 0);
  const householdFormula = (
    base: string,
    baseMembers: string,
    perMember: string,
    extra: string,
  ) =>
    `${base} + (${t(
      'ALLOCATION_HOUSEHOLD_MEMBERS',
    )} − ${baseMembers}) × ${perMember}${extraAmount ? ` + ${extra}` : ''}`;

  const values = [
    settings?.['base_amount'],
    settings?.['base_family_members'],
    settings?.['extra_per_member'],
    extraAmount,
  ].map((value) => (value === '' || value == null ? NaN : Number(value)));

  const formula = isFamilySize
    ? householdFormula(
        t('ALLOCATION_BASE_AMOUNT'),
        t('ALLOCATION_BASE_MEMBERS'),
        t('ALLOCATION_EXTRA_PER_MEMBER'),
        t('ALLOCATION_EXTRA_AMOUNT'),
      )
    : `${t('TOKEN_AMOUNT_PER_BENEFICIARY_LABEL')} × ${t(
        'TOTAL_BENEFICIARIES2',
      )}`;
  const [base, baseMembers, perMember, extra] = values.map(formatNum);
  const appliedFormula =
    isFamilySize && values.every(Number.isFinite)
      ? householdFormula(base, baseMembers, perMember, extra)
      : undefined;

  const Icon = isFamilySize ? Home : Users;

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 ${className}`}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.5rem] bg-blue-100">
        <Icon className="h-5 w-5 text-blue-600" aria-hidden />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">
            {t(
              isFamilySize
                ? 'ALLOCATION_HOUSEHOLD_TITLE'
                : 'ALLOCATION_TYPE_EQUAL',
            )}
          </p>
          <span className="inline-flex items-center gap-1 rounded bg-green-100 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-green-800">
            <Check className="h-3 w-3" aria-hidden />
            {t('ALLOCATION_ACTIVE')}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {t(
            isFamilySize
              ? 'ALLOCATION_HOUSEHOLD_SUMMARY'
              : 'ALLOCATION_EQUAL_SUMMARY',
          )}
        </p>

        <div className="mt-3 flex flex-col gap-x-3 gap-y-1 border-t pt-3 sm:flex-row sm:items-baseline">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t('ALLOCATION_CALCULATION')}
          </span>
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-semibold" data-testid="allocation-formula">
              <Formula text={formula} />
            </p>
            {appliedFormula && (
              <p
                className="text-muted-foreground"
                data-testid="allocation-formula-applied"
              >
                {t('ALLOCATION_PROJECT_VALUES')}:{' '}
                <Formula text={appliedFormula} />
              </p>
            )}
          </div>
        </div>
      </div>

      <TooltipProvider delayDuration={100}>
        <Tooltip>
          <TooltipTrigger
            type="button"
            aria-label={t('ALLOCATION_MORE_INFO')}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <Info className="h-5 w-5" />
          </TooltipTrigger>
          <TooltipContent side="left" className="max-w-xs">
            {t(
              isFamilySize
                ? 'ALLOCATION_HOUSEHOLD_INFO'
                : 'ALLOCATION_EQUAL_INFO',
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
