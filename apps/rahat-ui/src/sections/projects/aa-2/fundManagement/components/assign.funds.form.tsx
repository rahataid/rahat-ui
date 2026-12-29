import { zodResolver } from '@hookform/resolvers/zod';
import {
  useAllocationFormula,
  useBeneficiaryGroups,
  useFundAssignmentStore,
  useSuggestAllocation,
  useValidateTokenAssignment,
} from '@rahat-ui/query';
import { resolveBackendErrorMessage } from '@rahat-ui/query/utils/i18n/backend-error';
import { BeneficiaryGroupListItem } from '@rahat-ui/types';
import { useProjectBalance } from 'apps/rahat-ui/src/hooks/aa/utils';
import { useBoolean } from 'apps/rahat-ui/src/hooks/use-boolean';
import { UUID } from 'crypto';
import dynamic from 'next/dynamic';
import { Button } from 'libs/shadcn/src/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from 'libs/shadcn/src/components/ui/form';
import { Input } from 'libs/shadcn/src/components/ui/input';
import DropdownSearch from 'apps/rahat-ui/src/common/search.dropdown';
import { FormInput } from 'apps/rahat-ui/src/common';
import ConfirmationDialog from 'apps/rahat-ui/src/common/confirmationDialog';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useTranslations } from 'next-intl';
import {
  buildFundAssignmentFormSchema,
  FundAssignmentFormValues,
} from './schemas/funds.validation';
import { toAsciiDigits } from 'apps/rahat-ui/src/utils/i18n/numeral';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';

const ErrorInfoPopupModel = dynamic(() => import('./errorInfoPopupModel'));

// Explicit empty defaults — used by both useForm and the Clear button
// so form.reset() always returns to a truly blank state
const DEFAULT_VALUES: FundAssignmentFormValues = {
  title: '',
  beneficiaryGroupId: '',
  tokenAmountPerBenef: 0,
  totalTokenAmount: 0,
};

export type FundDraft = Pick<
  FundAssignmentFormValues,
  'title' | 'beneficiaryGroupId' | 'tokenAmountPerBenef' | 'totalTokenAmount'
>;

export default function AssignFundsForm({
  handleStepChange,
  draft,
  onDraftChange,
  onClear,
}: {
  handleStepChange: (step: number) => void;
  draft?: FundDraft | null;
  onDraftChange?: (values: FundDraft, isDirty: boolean) => void;
  onClear?: () => void;
}) {
  const t = useTranslations('AA_PROJECT');
  const tb = useTranslations();
  const formatNum = useNumberFormat();
  const params = useParams();
  const projectId = params.id as UUID;

  const errorModule = useBoolean();
  const [errorData, setErrorData] = useState<any>(null);
  const [showClearDialog, setShowClearDialog] = useState(false);

  const validateTokenAction = useValidateTokenAssignment();
  const suggestAllocation = useSuggestAllocation();
  const {
    isReady: isFormulaReady,
    isFamilySize,
    errorKey: formulaErrorKey,
  } = useAllocationFormula(projectId);

  const FundAssignmentFormSchema = buildFundAssignmentFormSchema(
    t,
    isFamilySize,
  );
  const form = useForm<FundAssignmentFormValues>({
    resolver: zodResolver(FundAssignmentFormSchema),
    defaultValues: DEFAULT_VALUES,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const { control, handleSubmit, watch, reset, trigger, setValue } = form;

  const handleClearForm = () => {
    reset(DEFAULT_VALUES);
    dropSuggestion();
    onClear?.();
    setShowClearDialog(false);
  };

  const benGroups = useBeneficiaryGroups(
    projectId,
    { tokenAssigned: false },
    { refetchOnMount: 'always' },
  );

  const projectBalance = useProjectBalance(projectId);

  const { setAssignedFundData, assignedFundData } = useFundAssignmentStore(
    (state) => ({
      setAssignedFundData: state.setAssignedFundData,
      assignedFundData: state.assignedFundData,
    }),
  );

  // Suggested amounts belong to one group and total; forget them on any change
  const dropSuggestion = () => {
    if (assignedFundData?.reserveTokenPayload?.allocations) {
      setAssignedFundData({});
    }
  };

  const tokenPerBenef = watch('tokenAmountPerBenef');
  const totalTokenAmount = watch('totalTokenAmount');
  const selectedGroupId = watch('beneficiaryGroupId');
  const title = watch('title');
  const { isDirty } = form.formState;
  const isDraftRestored = useRef(false);

  useEffect(() => {
    onDraftChange?.(
      {
        title,
        beneficiaryGroupId: selectedGroupId,
        tokenAmountPerBenef: tokenPerBenef,
        totalTokenAmount,
      },
      isDirty,
    );
  }, [
    title,
    selectedGroupId,
    tokenPerBenef,
    totalTokenAmount,
    isDirty,
    onDraftChange,
  ]);

  useEffect(() => {
    if (isDraftRestored.current || !draft || !benGroups.data) return;
    isDraftRestored.current = true;
    if (assignedFundData?.reserveTokenPayload) return;
    const isGroupEligible = benGroups.data.some(
      (group) => group.uuid === draft.beneficiaryGroupId,
    );
    reset({
      ...DEFAULT_VALUES,
      title: draft.title ?? '',
      beneficiaryGroupId: isGroupEligible ? draft.beneficiaryGroupId : '',
      tokenAmountPerBenef: draft.tokenAmountPerBenef ?? 0,
      totalTokenAmount: draft.totalTokenAmount ?? 0,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, benGroups.data]);

  // Pre-fill form when returning from a later step
  useEffect(() => {
    const payload = assignedFundData?.reserveTokenPayload;
    if (!payload) return;
    reset({
      title: payload.title ?? '',
      beneficiaryGroupId: payload.beneficiaryGroupId ?? '',
      tokenAmountPerBenef: payload.tokenAmountPerBenef ?? 0,
      totalTokenAmount: payload.numberOfTokens ?? 0,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAssignFunds = async (data: FundAssignmentFormValues) => {
    if (
      projectBalance === undefined ||
      projectBalance < 0 ||
      isNaN(projectBalance)
    ) {
      toast.error(t('INSUFFICIENT_PROJECT_BALANCE'));
      return;
    }

    if (projectBalance < data.totalTokenAmount) {
      toast.error(t('INSUFFICIENT_PROJECT_BALANCE_TO_ASSIGN'));
      return;
    }

    const validationResult = (await validateTokenAction.mutateAsync({
      projectUUID: projectId,
      groupId: data.beneficiaryGroupId,
    })) as any;

    if (validationResult?.isAssignable === false) {
      setErrorData(validationResult);
      errorModule.onTrue();
      return;
    }

    if (validationResult?.fiatRedeemNotCompleted?.length > 0) {
      setErrorData(validationResult);
      errorModule.onTrue();
      return;
    }

    proceedToNextStep(data);
  };

  const proceedToNextStep = async (
    data: FundAssignmentFormValues,
    skipOldPayoutForRemaining = false,
  ) => {
    const selectedGroup = benGroups?.data.find(
      (group) => group.uuid === data.beneficiaryGroupId,
    );

    let allocations;
    if (isFamilySize) {
      allocations = await fetchAllocations(data);
      if (!allocations) return;
    }

    const reserveTokenPayload = {
      beneficiaryGroupId: data.beneficiaryGroupId,
      numberOfTokens: data.totalTokenAmount,
      title: data.title,
      beneficiaryName: selectedGroup?.name ?? '',
      ...(allocations
        ? { allocations }
        : { tokenAmountPerBenef: data.tokenAmountPerBenef }),
      ...(skipOldPayoutForRemaining && { skipOldPayoutForRemaining: true }),
    };

    setAssignedFundData({
      projectUUID: projectId,
      reserveTokenPayload,
      // Wallets whose remaining payout gets cancelled — shown on the payout step
      cancelWallets: skipOldPayoutForRemaining
        ? errorData?.foundAssignedBenf ?? []
        : [],
    });
    handleStepChange(1);
  };

  const fetchAllocations = async (data: FundAssignmentFormValues) => {
    try {
      return await suggestAllocation.mutateAsync({
        projectUUID: projectId,
        beneficiaryGroupId: data.beneficiaryGroupId,
        totalTokensReserved: data.totalTokenAmount,
      });
    } catch (error: any) {
      const code = error?.response?.data?.code;
      if (code === 'ALLOCATION_TOTAL_TOO_SMALL') {
        form.setError('totalTokenAmount', {
          message: resolveBackendErrorMessage(
            tb,
            code,
            error?.response?.data?.params,
            ['STAKEHOLDERS_GROUPS'],
            error?.response?.data?.message,
          ),
        });
      }
      setAssignedFundData({});
      return undefined;
    }
  };

  // Recompute total token amount whenever per-beneficiary amount or selected group changes
  useEffect(() => {
    // With a formula the total is typed, so it must not be overwritten
    if (!isFormulaReady || isFamilySize) return;
    const selectedGroup = benGroups?.data.find(
      (group) => group?.uuid === selectedGroupId,
    );
    const count = selectedGroup?._count?.beneficiaries ?? 0;
    const total = tokenPerBenef * count;

    if (!isNaN(total)) {
      setValue('totalTokenAmount', total);
    }
    // `form` is a stable ref from useForm — intentionally excluded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    tokenPerBenef,
    selectedGroupId,
    benGroups.data,
    isFormulaReady,
    isFamilySize,
  ]);

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit(handleAssignFunds)}>
        <div className=" border rounded-sm p-4 flex flex-col space-y-4">
          <FormField
            control={control}
            name="title"
            render={({ field }) => {
              return (
                <FormItem>
                  <FormLabel required>{t('TITLE')}</FormLabel>
                  <FormControl>
                    <FormInput
                      type="text"
                      placeholder={t('WRITE_TOKEN_TITLE')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <FormField
              control={control}
              name="beneficiaryGroupId"
              render={({ field }) => (
                <FormItem className="flex flex-col space-y-3 w-full">
                  <FormLabel required className="mt-1">
                    {t('BENEFICIARY_GROUP')}
                  </FormLabel>
                  <DropdownSearch
                    selectedLabel={
                      benGroups.data?.find(
                        (group) => group.uuid === field.value,
                      )?.name
                    }
                    placeholder={t('SELECT_BENEFICIARY_GROUP')}
                    searchPlaceholder={t('SEARCH_BENEFICIARY_GROUP')}
                    emptyMessage={t('NO_BENEFICIARY_GROUP_FOUND')}
                    options={
                      benGroups?.data?.map((g: BeneficiaryGroupListItem) => ({
                        label: g.name,
                        value: g.uuid,
                        data: g,
                      })) || []
                    }
                    onSelect={(selectedGroup) => {
                      dropSuggestion();
                      setValue('beneficiaryGroupId', selectedGroup.uuid, {
                        shouldDirty: true,
                        shouldValidate: true,
                        shouldTouch: true,
                      });
                    }}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
            {!isFamilySize && (
              <FormField
                control={control}
                name="tokenAmountPerBenef"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel required>
                      {t('TOKEN_AMOUNT_PER_BENEFICIARY_LABEL')}
                    </FormLabel>
                    <FormControl>
                      <FormInput
                        type="number"
                        placeholder={t('WRITE_TOKEN_AMOUNT')}
                        {...field}
                        value={field.value === 0 ? '' : field.value}
                        onChange={(e) => {
                          // Normalize Devanagari digits before reading the
                          // value as a number — e.target.valueAsNumber alone
                          // can't recover from non-ASCII digits that slip
                          // past the browser's number-input filtering (e.g.
                          // via paste or a mobile Devanagari keyboard).
                          const ascii = toAsciiDigits(e.target.value);
                          field.onChange(ascii === '' ? NaN : Number(ascii));
                          trigger('tokenAmountPerBenef');
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={control}
              name="totalTokenAmount"
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel required={isFamilySize}>
                    {t('TOTAL_TOKEN_AMOUNT_LABEL')}
                  </FormLabel>
                  <FormControl>
                    {isFamilySize ? (
                      <FormInput
                        type="number"
                        placeholder={t('WRITE_TOKEN_AMOUNT')}
                        {...field}
                        value={field.value === 0 ? '' : field.value}
                        onChange={(e) => {
                          const ascii = toAsciiDigits(e.target.value);
                          dropSuggestion();
                          field.onChange(ascii === '' ? NaN : Number(ascii));
                          trigger('totalTokenAmount');
                        }}
                      />
                    ) : (
                      <Input
                        type="text"
                        className="bg-gray-500 text-white"
                        name={field.name}
                        value={formatNum(field.value)}
                        readOnly
                        disabled
                      />
                    )}
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {formulaErrorKey && (
            <p className="text-sm text-destructive">{t(formulaErrorKey)}</p>
          )}
          <div className="flex justify-end items-center">
            <div className="flex space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowClearDialog(true)}
                className="px-10 rounded-sm w-40"
              >
                {t('CLEAR')}
              </Button>

              <Button
                type="submit"
                className="px-10 rounded-sm w-40"
                disabled={
                  !isFormulaReady ||
                  validateTokenAction.isPending ||
                  suggestAllocation.isPending
                }
              >
                {validateTokenAction.isPending || suggestAllocation.isPending
                  ? t('VALIDATING')
                  : t('CONFIRM')}
              </Button>
            </div>
          </div>
        </div>
      </form>
      <ErrorInfoPopupModel
        validateModal={errorModule}
        errorData={errorData}
        onContinue={() => {
          errorModule.onFalse();
          proceedToNextStep(
            form.getValues(),
            errorData?.isAssignable === false,
          );
        }}
      />
      <ConfirmationDialog
        isConfirmationDialogOpen={showClearDialog}
        onCancel={() => setShowClearDialog(false)}
        onConfirm={handleClearForm}
        dialogTitle={t('CLEAR_FORM')}
        dialogMessage={t('FORM_CLEAR_ALERT')}
        confirmLabel={t('CLEAR_ALL')}
      />
    </Form>
  );
}
