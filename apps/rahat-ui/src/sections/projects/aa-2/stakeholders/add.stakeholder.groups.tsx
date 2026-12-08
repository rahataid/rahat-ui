'use client';
import React, { useEffect, useState } from 'react';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table';
import { useProjectSelectStakeholdersTableColumns } from './columns';
import { buildStakeholderGroupSchema } from './schemas/stakeholder-group.validation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Back,
  CustomPagination,
  DemoTable,
  Heading,
} from 'apps/rahat-ui/src/common';
import ConfirmationDialog from 'apps/rahat-ui/src/common/confirmationDialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@rahat-ui/shadcn/src/components/ui/form';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { UUID } from 'crypto';
import {
  useCreateStakeholdersGroups,
  usePagination,
  useSingleStakeholdersGroup,
  useStakeholders,
  useStakeholdersGroups,
  useStakeholdersGroupsStore,
  useStakeholdersStore,
  useUpdateStakeholdersGroups,
} from '@rahat-ui/query';
import StakeholdersTableFilters from './component/stakeholders.table.filters';
import { useDebounce } from 'apps/rahat-ui/src/utils/useDebouncehooks';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { FormInput } from 'apps/rahat-ui/src/common';

const UpdateOrAddStakeholdersGroup = () => {
  const formatNum = useNumberFormat();
  const params = useParams();
  const projectId = params.id as UUID;
  const groupId = params.editId as UUID;
  const router = useRouter();
  const isEditing = Boolean(groupId);
  const t = useTranslations('AA_PROJECT');
  const [showClearDialog, setShowClearDialog] = useState(false);

  const stakeholderGroupSchema = React.useMemo(
    () => buildStakeholderGroupSchema(t),
    [t],
  );

  const form = useForm<z.infer<typeof stakeholderGroupSchema>>({
    resolver: zodResolver(stakeholderGroupSchema),
    defaultValues: {
      name: '',
      stakeholders: [],
    },
  });

  const {
    setValue,
    trigger,
    setError,
    formState,
    handleSubmit,
    control,
    reset,
  } = form;

  const {
    filters,
    setFilters,
    pagination,
    setNextPage,
    setPrevPage,
    setPerPage,
    selectedListItems,
    setSelectedListItems,
    resetSelectedListItems,
    setPagination,
  } = usePagination();

  const debounceSearch = useDebounce(filters, 500);
  const { isLoading } = useStakeholders(projectId, {
    ...pagination,
    ...debounceSearch,
  });

  useStakeholdersGroups(projectId, {
    sort: 'createdAt',
    order: 'desc',
  });

  const { stakeholdersGroups } = useStakeholdersGroupsStore((state) => ({
    stakeholdersGroups: state.stakeholdersGroups,
  }));

  const { data: stakeholdersGroupDetail } = useSingleStakeholdersGroup(
    projectId,
    groupId,
  );

  const { stakeholders, stakeholdersMeta } = useStakeholdersStore((state) => ({
    stakeholders: state.stakeholders,
    stakeholdersMeta: state.stakeholdersMeta,
  }));

  useEffect(() => {
    if (!isEditing || !stakeholdersGroupDetail) return;

    const preSelected =
      stakeholdersGroupDetail.stakeholders?.reduce(
        (acc: Record<string, boolean>, stakeholder) => {
          acc[stakeholder.uuid] = true;
          return acc;
        },
        {},
      ) ?? {};

    setValue('name', stakeholdersGroupDetail.name ?? '', {
      shouldValidate: true,
    });
    setSelectedListItems(preSelected);
  }, [isEditing, stakeholdersGroupDetail, form, setSelectedListItems]);

  const createStakeholdersGroup = useCreateStakeholdersGroups();
  const updateStakeholdersGroup = useUpdateStakeholdersGroups();

  const handleButtonClick = () => {
    const selectedIds = Object.keys(selectedListItems).filter(
      (key) => selectedListItems[key],
    );
    setValue('stakeholders', selectedIds);
    trigger('stakeholders');
  };

  const handleCreateGroup = async (
    data: z.infer<typeof stakeholderGroupSchema>,
  ) => {
    const existingGroups = stakeholdersGroups || [];
    const groupExists = existingGroups?.some((group: any) => {
      if (isEditing && group.uuid === groupId) {
        return false;
      }
      return group.name.toLowerCase() === data.name.trim().toLowerCase();
    });

    if (groupExists) {
      setError('name', {
        type: 'manual',
        message: t('GROUP_WITH_THIS_NAME_ALREADY_EXISTS'),
      });
      return;
    }

    const stakeholdersList = data.stakeholders.map((uuid) => ({ uuid }));

    const payload = {
      projectUUID: projectId,
      stakeholdersGroupPayload: {
        name: data.name.trim(),
        stakeholders: stakeholdersList,
      },
    };

    const updatePayload = {
      projectUUID: projectId,
      stakeholdersGroupPayload: {
        uuid: stakeholdersGroupDetail?.uuid,
        name: data.name.trim(),
        stakeholders: stakeholdersList,
      },
    };

    try {
      if (isEditing) {
        await updateStakeholdersGroup.mutateAsync(updatePayload);
        router.replace(
          `/projects/aa/${projectId}/stakeholders/groups/${groupId}`,
        );
      } else {
        await createStakeholdersGroup.mutateAsync(payload);
        router.push(
          `/projects/aa/${projectId}/stakeholders?tab=stakeholdersGroup`,
        );
      }
    } catch (error) {
      console.error('Error creating/updating group:', error);
    }
  };

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const columns = useProjectSelectStakeholdersTableColumns();

  const handleSelectionChange = (updaterOrValue: any) => {
    setSelectedListItems(updaterOrValue);
    if (formState.isSubmitted) {
      const newSelection =
        typeof updaterOrValue === 'function'
          ? updaterOrValue(selectedListItems)
          : updaterOrValue;
      const selectedIds = Object.keys(newSelection).filter(
        (key) => newSelection[key],
      );
      setValue('stakeholders', selectedIds, { shouldValidate: true });
    }
  };

  const table = useReactTable({
    manualPagination: true,
    data: stakeholders || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: handleSelectionChange,
    getRowId: (row) => row.uuid as string,
    state: {
      columnVisibility,
      rowSelection: selectedListItems,
    },
  });
  const { stakeholders: stakeholdersError } = formState.errors;

  return (
    <div className="px-4 pt-1 pb-4">
      <Form {...form}>
        <form onSubmit={handleSubmit(handleCreateGroup)}>
          <div className="flex flex-col">
            <div className="mb-1">
              <Back
                path={
                  isEditing
                    ? `/projects/aa/${projectId}/stakeholders/groups/${groupId}`
                    : `/projects/aa/${projectId}/stakeholders?tab=stakeholdersGroup`
                }
              />
              <div className="flex items-center justify-between">
                <h1 className="font-semibold text-[clamp(16px,2vw,28px)]">
                  {isEditing
                    ? t('UPDATE_STAKEHOLDER_GROUP')
                    : t('CREATE_STAKEHOLDER_GROUP')}
                </h1>
                <div className="flex gap-2 items-center">
                  <Button
                    type="button"
                    className="min-w-[clamp(60px,8vw,120px)] rounded-sm h-[clamp(28px,3vw,36px)] px-[clamp(8px,1vw,16px)] text-[clamp(11px,1vw,14px)]"
                    onClick={() => setShowClearDialog(true)}
                    variant="outline"
                  >
                    {t('CLEAR')}
                  </Button>
                  <Button
                    type="submit"
                    className="min-w-[clamp(60px,8vw,120px)] rounded-sm h-[clamp(28px,3vw,36px)] px-[clamp(8px,1vw,16px)] text-[clamp(11px,1vw,14px)]"
                    onClick={handleButtonClick}
                  >
                    {isEditing ? t('UPDATE') : t('ADD')}
                    {Object.keys(selectedListItems).length > 0 &&
                      ` (${formatNum(Object.keys(selectedListItems).length)} ${t('STAKEHOLDERS').toLowerCase()})`}
                  </Button>
                </div>
              </div>
            </div>
            {/* <p className="text-muted-foreground text-[clamp(11px,1vw,14px)] mb-1">
              {isEditing ? '' : 'Fill the form below to create a new'}
            </p> */}
            <div className="mb-1">
              <FormField
                control={control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>{t('STAKEHOLDER_GROUP_NAME')}</FormLabel>
                    <FormControl>
                      <FormInput
                        placeholder={t('WRITE_STAKEHOLDER_GROUP_NAME')}
                        className="w-full rounded-md text-[clamp(11px,1vw,14px)]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="rounded-md border p-3">
            <Heading
              title=" "
              description={
                isEditing
                  ? t('SELECT_STAKEHOLDERS_TO_UPDATE_GROUP')
                  : t('SELECT_STAKEHOLDERS_TO_CREATE_GROUP')
              }
              titleStyle="text-xl"
            />

            <StakeholdersTableFilters
              projectID={projectId}
              filters={filters}
              setFilters={setFilters}
            />

            <DemoTable
              table={table}
              tableHeight="h-[max(50vh,calc(90vh-230px))]"
              fixedLayout={false}
              loading={isLoading && !stakeholders.length}
            />

            {stakeholdersError && (
              <p className="text-sm text-red-500 mt-2">
                {stakeholdersError.message}
              </p>
            )}

            <CustomPagination
              meta={
                stakeholdersMeta || {
                  total: 0,
                  currentPage: 0,
                  lastPage: 0,
                  perPage: 0,
                  next: null,
                  prev: null,
                }
              }
              handleNextPage={setNextPage}
              handlePrevPage={setPrevPage}
              handlePageSizeChange={setPerPage}
              currentPage={pagination.page}
              perPage={pagination.perPage}
              setPagination={setPagination}
              total={stakeholdersMeta?.lastPage || 0}
            />

          </div>
        </form>
      </Form>
      <ConfirmationDialog
        isConfirmationDialogOpen={showClearDialog}
        onCancel={() => setShowClearDialog(false)}
        onConfirm={() => {
          reset();
          resetSelectedListItems();
          setShowClearDialog(false);
        }}
        dialogTitle={t('CLEAR_FORM')}
        dialogMessage={t('FORM_CLEAR_ALERT')}
        confirmLabel={t('CLEAR_ALL')}
      />
    </div>
  );
};

export default UpdateOrAddStakeholdersGroup;
