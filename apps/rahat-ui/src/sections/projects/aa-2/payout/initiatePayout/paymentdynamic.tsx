'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { UUID } from 'crypto';

import {
  PayoutMode,
  PayoutType,
  PROJECT_SETTINGS_KEYS,
  useAAVendorsList,
  useApprovalFlowSettings,
  useBeneficiariesGroups,
  useCreatePayout,
  usePaymentProviders,
  useSingleBeneficiaryGroup,
  useTabConfiguration,
} from '@rahat-ui/query';

import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';
import {
  RadioGroup,
  RadioGroupItem,
} from '@rahat-ui/shadcn/src/components/ui/radio-group';
import { Switch } from '@rahat-ui/shadcn/src/components/ui/switch';

import {
  ColumnFiltersState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';

import {
  Back,
  ClientSidePagination,
  Heading,
  SearchInput,
} from 'apps/rahat-ui/src/common';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { translateValue } from 'apps/rahat-ui/src/utils/i18n/translateValue';

import BeneficiariesGroupTable from './beneficiariesGroupTable';
import useBeneficiariesGroupTableColumn from './useBeneficiariesGroupTablecolumn';
import { useBeneficiaryPiiColumns } from '../../beneficiary/pii/use.pii.columns';
import { useShowPii } from '../../beneficiary/pii/use.show.pii';
import { PaymentDialog } from './payment.dialog';
import { PayoutSkeleton } from './pauoutSkeleton';
import { AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { buildPaymentSchema } from './schemas/payout.validation';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@rahat-ui/shadcn/src/components/ui/form';
import DropdownSearch from 'apps/rahat-ui/src/common/search.dropdown';
import ConfirmationDialog from 'apps/rahat-ui/src/common/confirmationDialog';

export interface PaymentState {
  method: string; // dynamic payout type key
  mode: PayoutMode;
  group: Record<string, any>;
  vendor: Record<string, any>;
  paymentProvider: Record<string, any>;
}

const initialFormState: PaymentState = {
  method: '',
  mode: PayoutMode.ONLINE,
  group: {},
  vendor: {},
  paymentProvider: {},
};

export default function PaymentInitiation() {
  const tv = useTranslations('AA_PROJECT_WITH_CASH_TRACKER');
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');
  const paymentSchema = useMemo(() => buildPaymentSchema(t), [t]);
  const params = useParams();
  const projectID = params.id as UUID;
  const searchParams = useSearchParams();
  const navigation = searchParams.get('from');
  const router = useRouter();
  const formatNum = useNumberFormat();
  const { data: payoutTypes, isLoading } = useTabConfiguration(
    projectID as UUID,
    PROJECT_SETTINGS_KEYS.PAYOUT_TYPE_CONFIG,
  );

  const form = useForm({
    defaultValues: initialFormState,
    resolver: zodResolver(paymentSchema),
  });

  const { setValue, reset, watch, trigger, control } = form;
  const [showClearDialog, setShowClearDialog] = useState(false);

  const handleClearForm = () => {
    reset(initialFormState);
    setShowClearDialog(false);
  };

  // const [formState, setFormState] = useState<PaymentState>(initialFormState);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const formState = watch();

  const { data: paymentProviders, isLoading: isPaymentProvidersLoading } =
    usePaymentProviders({
      projectUUID: projectID,
    });
  const { data: beneficiaryGroups, isLoading: isBeneficiaryGroupsLoading } =
    useBeneficiariesGroups(
      projectID,
      {
        perPage: '100',
        tokenAssigned: true,
        hasPayout: false,
      },
      { staleTime: 0 },
    );
  const { data: vendors, isLoading: isVendorsLoading } = useAAVendorsList({
    projectUUID: projectID,
    page: 1,
    perPage: 100,
    order: 'desc',
    sort: 'createdAt',
  });

  const initiatePayout = useCreatePayout();
  const approvalLayers =
    useApprovalFlowSettings(projectID).layerCount('PAYOUT');
  const showPii = useShowPii();
  const piiColumns = useBeneficiaryPiiColumns((row) => row.beneficiary);
  const walletColumns = useBeneficiariesGroupTableColumn({
    // Make room for name and phone when they are shown.
    truncateWallet: showPii,
  });

  const { data: groupDetails, isLoading: isGroupDetailsLoading } =
    useSingleBeneficiaryGroup(projectID, formState.group?.uuid);

  // prepare table data based on selected group
  const tableData = useMemo(() => {
    const group = formState.group;
    const groupedBeneficiaries = groupDetails?.groupedBeneficiaries;
    if (!group || !groupedBeneficiaries?.length) return [];

    const totalTokens = group.tokensReserved?.[0]?.numberOfTokens || 0;
    const allocations = group.tokensReserved?.[0]?.allocations;
    const beneficiaryCount = groupedBeneficiaries.length;
    const tokensPerBeneficiary = totalTokens / beneficiaryCount;

    return groupedBeneficiaries.map((d: any) => ({
      beneficiary: d?.Beneficiary,
      walletAddress: d?.Beneficiary?.walletAddress,
      // Saved amounts win; someone added after the reservation has none
      assignedTokens: allocations
        ? allocations[d?.Beneficiary?.uuid] ?? 0
        : tokensPerBeneficiary,
    }));
  }, [formState.group, groupDetails]);

  const table = useReactTable({
    data: tableData,
    columns: [...piiColumns, ...walletColumns],
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: { columnFilters },
  });

  const handleSubmit = async () => {
    if (!formState.method || !formState.group) return;

    const payload: any = {
      type: formState.method === 'CVA' ? PayoutType.VENDOR : formState.method,
      mode: formState.mode,
      groupId: formState.group?.tokensReserved?.[0]?.uuid,
    };

    if (formState.paymentProvider?.id) {
      payload.payoutProcessorId = formState.paymentProvider.id;
      payload.extras = {
        paymentProviderName: formState.paymentProvider.name,
        paymentProviderType: formState.paymentProvider.type,
      };
    }

    if (formState.vendor?.uuid) {
      payload.payoutProcessorId = formState.vendor.uuid;
      payload.extras = {
        vendorName: formState.vendor.name,
        location: formState.vendor.location,
        contactNumber: formState.vendor.phone,
      };
    }

    await initiatePayout.mutateAsync({
      projectUUID: projectID,
      payload,
      needsApproval: approvalLayers > 0,
    });
    router.push(`/projects/aa/${projectID}/payout?tab=${navigation}`);
  };

  useEffect(() => {
    if (payoutTypes?.value.types.length) {
      setValue('method', payoutTypes.value.types[0].key);
    }
  }, [payoutTypes]);

  if (!formState || isLoading) {
    return <PayoutSkeleton />;
  }

  return (
    <div className="p-4">
      <Form {...form}>
        <form action="POST">
          <div className="flex flex-col space-y-0">
            <Back
              path={`/projects/aa/${projectID}/payout?tab=${
                navigation || 'payoutOverview'
              }`}
            />
            <div className="mt-4 flex justify-between items-center">
              <Heading
                title={tv('CREATE_PAYOUT')}
                description={tv('SELECT_BENEFICIARY_GROUP_TO_INITIATE_PAYMENT')}
              />
            </div>
          </div>

          {payoutTypes && payoutTypes?.value?.types?.length > 0 ? (
            <div className="border rounded-sm p-4 space-y-4 bg-white w-full">
              <div className="flex justify-between">
                <RadioGroup
                  value={formState.method}
                  onValueChange={(value) =>
                    reset({ ...initialFormState, method: value })
                  }
                  className="flex items-center space-x-6 mb-2 w-auto"
                >
                  {payoutTypes?.value.types.map((type) => (
                    <Label
                      key={type.key}
                      htmlFor={`method-${type.key.toLowerCase()}`}
                      className={`flex cursor-pointer items-center border p-3 w-auto justify-center rounded-sm space-x-2 ${
                        formState.method === type.key ? 'border-blue-400' : ''
                      }`}
                    >
                      <RadioGroupItem
                        value={type.key}
                        id={`method-${type.key.toLowerCase()}`}
                      />
                      <span>{translateValue(t, type.key, { fallback: type.label })}</span>
                    </Label>
                  ))}
                </RadioGroup>

                {formState.method &&
                  payoutTypes?.value?.types.find(
                    (t) => t.key === formState.method,
                  )?.toggle && (
                    <div className="flex items-center space-x-3">
                      <Switch
                        checked={formState.mode === PayoutMode.ONLINE}
                        onCheckedChange={(checked) =>
                          reset({
                            ...initialFormState,
                            method: formState.method,
                            mode: checked
                              ? PayoutMode.ONLINE
                              : PayoutMode.OFFLINE,
                          })
                        }
                        id="mode-switch"
                      />
                      <Label htmlFor="mode-switch">
                        {formState.mode === PayoutMode.ONLINE
                          ? t('ONLINE')
                          : t('OFFLINE')}
                      </Label>
                    </div>
                  )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={control}
                  name="group"
                  render={({ field }) => (
                    <FormItem className="flex flex-col space-y-3 w-full">
                      <FormLabel className="mt-1">{tv('BENEFICIARY_GROUP')}</FormLabel>
                      <DropdownSearch
                        selectedLabel={field.value?.name}
                        placeholder={tv('SELECT_BENEFICIARY_GROUP_PLACEHOLDER')}
                        searchPlaceholder={tv('SEARCH_BENEFICIARY_GROUP')}
                        emptyMessage={tv('NO_BENEFICIARY_GROUP_FOUND')}
                        isLoading={isBeneficiaryGroupsLoading}
                        options={
                          beneficiaryGroups?.data?.map((p: any) => ({
                            label: p.name,
                            value: p.id,
                            data: p,
                          })) || []
                        }
                        onSelect={field.onChange}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {formState.method && formState.mode === PayoutMode.OFFLINE && (
                  <FormField
                    control={control}
                    name="vendor"
                    render={({ field }) => (
                      <FormItem className="flex flex-col space-y-3 w-full">
                        <FormLabel className="mt-1">{tv('VENDOR')}</FormLabel>
                        <DropdownSearch
                          selectedLabel={field.value?.name}
                          placeholder={tv('SELECT_VENDOR_PLACEHOLDER')}
                          searchPlaceholder={tv('SEARCH_VENDOR')}
                          emptyMessage={tv('NO_VENDOR_FOUND')}
                          isLoading={isVendorsLoading}
                          options={
                            vendors?.data?.map((v: any) => ({
                              label: v.name,
                              value: v.uuid,
                              data: v,
                            })) || []
                          }
                          onSelect={field.onChange}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {formState.method &&
                  payoutTypes?.value?.types.find(
                    (t) => t.key === formState.method,
                  )?.payoutmethod && (
                    <FormField
                      control={control}
                      name="paymentProvider"
                      render={({ field }) => (
                        <FormItem className="flex flex-col space-y-3 w-full">
                          <FormLabel className="mt-1">{tv('PAYOUT_METHOD')}</FormLabel>
                          <DropdownSearch
                            selectedLabel={field.value?.name}
                            placeholder={tv('SELECT_PAYMENT_PROVIDER_PLACEHOLDER')}
                            searchPlaceholder={tv('SEARCH_PROVIDER')}
                            emptyMessage={tv('NO_PROVIDER_FOUND')}
                            isLoading={isPaymentProvidersLoading}
                            options={
                              paymentProviders?.map((p: any) => ({
                                label: p.name,
                                value: p.id,
                                data: p,
                              })) || []
                            }
                            onSelect={field.onChange}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
              </div>

              <div className="flex justify-end space-x-2 mt-4">
                <Button
                  variant="outline"
                  className="rounded-sm w-48"
                  type="button"
                  onClick={() => setShowClearDialog(true)}
                >
                  {tg('CLEAR')}
                </Button>
                <PaymentDialog
                  formState={formState}
                  handleSubmit={handleSubmit}
                  shouldTriggerDialog={trigger}
                  approvalLayers={approvalLayers}
                />
              </div>

              {Object.keys(formState?.group || {}).length > 0 && (
                <>
                  <div className="flex justify-between mt-4">
                    <div className="flex flex-col">
                      <h1 className="text-lg font-semibold">
                        {tv('SELECTED')} {formState.group.name}
                      </h1>
                      <p className="text-sm text-muted-foreground">
                        {formatNum(groupDetails?.groupedBeneficiaries?.length ?? 0)} {tg('TOTAL_BENEFICIARIES')}
                      </p>
                    </div>
                  </div>

                  <div className="my-0 py-0">
                    <SearchInput
                      name=""
                      className="mb-2 w-full"
                      value={
                        (table
                          .getColumn('walletAddress')
                          ?.getFilterValue() as string) ?? ''
                      }
                      onSearch={(e) =>
                        table
                          .getColumn('walletAddress')
                          ?.setFilterValue(e.target.value)
                      }
                    />
                    <BeneficiariesGroupTable
                      table={table}
                      loading={isGroupDetailsLoading}
                    />
                    <ClientSidePagination table={table} />
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col justify-center items-center mt-3 bg-gray-50 p-4">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-3">
                <AlertCircle className="text-red-500 w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-red-600 mb-3">
                {tv('ATTENTION')}
              </h2>
              <p className="text-center text-gray-600 max-w-2xl mb-8 leading-relaxed">
                {tv('NO_PAYOUT_TYPE_CONFIGURED_PLEASE_CONFIGURE')} {tv('SETTINGS_BEFORE_CREATING_A_PAYOUT')}
              </p>
            </div>
          )}
        </form>
      </Form>
      <ConfirmationDialog
        isConfirmationDialogOpen={showClearDialog}
        onCancel={() => setShowClearDialog(false)}
        onConfirm={handleClearForm}
        dialogTitle={tg('CLEAR_FORM')}
        dialogMessage={tg('FORM_CLEAR_ALERT')}
        confirmLabel={tg('CLEAR_ALL')}
      />
    </div>
  );
}
