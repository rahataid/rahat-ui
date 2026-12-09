import { useTranslations } from 'next-intl';
import { toAsciiDigits } from 'apps/rahat-ui/src/utils/i18n/numeral';
import { useLabelDigits } from 'apps/rahat-ui/src/utils/i18n/number';
import {
  useActivitiesCategories,
  useActivitiesStore,
  useBeneficiariesGroups,
  useCreateActivities,
  useListAllTransports,
  usePhases,
  usePhasesStore,
  useStakeholdersGroups,
  useUploadFile,
} from '@rahat-ui/query';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { Checkbox } from '@rahat-ui/shadcn/src/components/ui/checkbox';
import { Switch } from '@rahat-ui/shadcn/src/components/ui/switch';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@rahat-ui/shadcn/src/components/ui/form';
import { ScrollArea } from '@rahat-ui/shadcn/src/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@rahat-ui/shadcn/src/components/ui/select';
import { useUserList } from '@rumsan/react-query';
import {
  Back,
  FormInput,
  FormSelectTrigger,
  FormTextarea,
  Heading,
  UnsavedChangesDialog,
} from 'apps/rahat-ui/src/common';
import { useUnsavedChanges } from 'apps/rahat-ui/src/hooks/useUnsavedChanges';
import { useSessionFormStorage } from 'apps/rahat-ui/src/hooks/useSessionFormStorage';
import DropdownSearch from 'apps/rahat-ui/src/common/search.dropdown';
import { validateFile } from 'apps/rahat-ui/src/utils/file.validation';
import { isFileNameDuplicate } from 'apps/rahat-ui/src/utils/file.utils';
import { UUID } from 'crypto';
import {
  TooltipContent,
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
} from 'libs/shadcn/src/components/ui/tooltip';
import {
  CloudUpload,
  FileCheck,
  Info,
  LayoutTemplate,
  LoaderCircle,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import React, {
  useMemo,
  useEffect,
  useState,
  ChangeEvent,
  useCallback,
  useRef,
} from 'react';
import { toast } from 'react-toastify';
import { z } from 'zod';
import AddCommunicationForm from '../components/communication.form';
import CommunicationDataCard from '../components/communicationDataCard';
import {
  CommunicationData,
  GroupType,
} from 'apps/rahat-ui/src/types/communication';
import { useActivityForm } from '../hooks/useActivityForm';
import { buildCommunicationPayloads } from 'apps/rahat-ui/src/utils/buildCommunicationPayload';
import ViewTemplate from 'apps/rahat-ui/src/sections/projects/aa-2/activities/components/viewTemplate';
import {
  CommunicationDetails,
  Template,
} from 'apps/rahat-ui/src/types/activities';
import ConfirmationDialog from 'apps/rahat-ui/src/common/confirmationDialog';
import { useBoolean } from 'apps/rahat-ui/src/hooks/use-boolean';
import TooltipWrapper from 'apps/rahat-ui/src/components/tooltip.wrapper';
import { GroupPurpose } from 'apps/rahat-ui/src/constants/beneficiary.const';
export const DurationData = [
  { value: 'hours', label: 'Hours' },
  { value: 'days', label: 'Days' },
];

type ActivityDraft = {
  values: any;
  communicationData: CommunicationData[];
  commValues?: any;
};

const EMPTY_ACTIVITY_DRAFT: ActivityDraft = {
  values: {},
  communicationData: [],
};

// Explicit reset target (mirrors useActivityForm defaults) so Clear never
// depends on implicitly captured defaults.
const ACTIVITY_DEFAULT_VALUES = {
  title: '',
  responsibility: '',
  responsibleStation: '',
  phaseId: '',
  categoryId: '',
  leadTime: '',
  description: '',
  activityDocuments: [],
  isTemplate: false,
  isAutomated: false,
};

export default function AddActivities() {
  const t = useTranslations('AA_PROJECT');
  const formatDigits = useLabelDigits();
  const tg = useTranslations('GLOBAL');
  const addCommunicationOpen = useBoolean(false);
  const editCommunicationOpen = useBoolean();
  const templateConfirmDialog = useBoolean(false);
  const pendingTemplateValue = useBoolean(false);
  const audioUploading = useBoolean(false);
  const viewTemplateOpen = useBoolean(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    null,
  );
  const [communicationData, setCommunicationData] = useState<
    CommunicationData[]
  >([]);

  const [uploadingFileName, setUploadingFileName] = useState<string | null>(
    null,
  );
  const communicationFormRef = useRef<HTMLDivElement>(null);
  const createActivity = useCreateActivities();
  const uploadFile = useUploadFile();
  const { id: projectID } = useParams();
  const searchParams = useSearchParams();
  const phaseId = searchParams.get('phaseId');
  const navPae = searchParams.get('nav');
  const router = useRouter();

  const { data: users } = useUserList({
    page: 1,
    perPage: 9999,
    sort: 'createdAt',
    roles: 'admin , manager',
  });
  useActivitiesCategories(projectID as UUID);
  usePhases(projectID as UUID);

  const { categories } = useActivitiesStore((state) => ({
    categories: state.categories,
  }));
  const { phases } = usePhasesStore((state) => ({
    phases: state.phases,
  }));

  const activitiesListPath =
    navPae === 'mainPage'
      ? `/projects/aa/${projectID}/activities`
      : `/projects/aa/${projectID}/activities/list/${phases
          .find((p) => p.uuid === phaseId)
          ?.name.toLowerCase()}`;

  useStakeholdersGroups(projectID as UUID, {});
  useBeneficiariesGroups(projectID as UUID, {
    excludeGroupPurpose: GroupPurpose.GENERAL,
  });
  const appTransports = useListAllTransports();

  const { FormSchema, form, communicationForm, defaultCommunicationValues } =
    useActivityForm(appTransports);

  const hasInteracted = useRef(false);
  const isRestored = useRef(false);
  const isSubmittingRef = useRef(false);
  const [showClearDialog, setShowClearDialog] = useState(false);

  const { loadSaved, saveData, clearSaved } =
    useSessionFormStorage<ActivityDraft>({
      key: 'activity_draft',
      projectId: projectID as string,
      defaultValue: EMPTY_ACTIVITY_DRAFT,
    });

  // Restore saved draft once the project is known
  useEffect(() => {
    if (isRestored.current || !projectID) return;
    const saved = loadSaved();
    if (saved?.values && Object.keys(saved.values).length > 0) {
      form.reset(saved.values);
    }
    if (saved?.communicationData && saved.communicationData.length > 0) {
      setCommunicationData(saved.communicationData);
    }
    if (saved?.commValues && Object.keys(saved.commValues).length > 0) {
      communicationForm.reset(saved.commValues);
    }
    isRestored.current = true;
  }, [projectID]);

  const saveCurrentForm = () => {
    saveData({
      values: form.getValues(),
      communicationData,
      commValues: communicationForm.getValues(),
    });
  };

  const hasUnsavedChanges =
    !isSubmittingRef.current &&
    hasInteracted.current &&
    (form.formState.isDirty ||
      communicationData.length > 0 ||
      communicationForm.formState.isDirty);

  const {
    showDialog,
    handleConfirmLeave,
    handleCancelLeave,
    handleDiscardLeave,
  } = useUnsavedChanges({
    hasUnsavedChanges,
    onConfirm: () => {
      saveCurrentForm();
    },
    onDiscard: () => {
      clearSaved();
    },
  });

  // Persist the draft when the page is hidden/refreshing so filled values
  // survive a reload even without going through the leave dialog.
  const saveCurrentFormRef = useRef(saveCurrentForm);
  saveCurrentFormRef.current = saveCurrentForm;
  const hasUnsavedChangesRef = useRef(hasUnsavedChanges);
  hasUnsavedChangesRef.current = hasUnsavedChanges;
  useEffect(() => {
    const handlePageHide = () => {
      if (hasUnsavedChangesRef.current) saveCurrentFormRef.current();
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => window.removeEventListener('pagehide', handlePageHide);
  }, []);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const filesArray = Array.from(files);

      for (const file of filesArray) {
        const currentFiles = form.getValues('activityDocuments') || [];

        // Check for duplicates by comparing with both server and original file names
        const existingFileNames = currentFiles.map((f) => f.fileName);
        const existingOriginalNames = currentFiles
          .map((f) => (f as any).originalFileName)
          .filter(Boolean);

        const isDuplicateInFiles = isFileNameDuplicate(
          file.name,
          existingFileNames,
        );
        const isDuplicateInOriginals =
          existingOriginalNames.some((origName: string) =>
            isFileNameDuplicate(file.name, [origName]),
          ) || existingOriginalNames.includes(file.name);

        const isDuplicateFile = isDuplicateInFiles || isDuplicateInOriginals;

        if (isDuplicateFile) {
          toast.error(t('CANNOT_UPLOAD_DUPLICATE_FILE', { name: file.name }));
          continue;
        }

        if (!validateFile(file, t)) {
          continue;
        }

        // Add temporary file entry immediately to show in UI
        const tempFile = {
          fileName: file.name,
          mediaURL: '', // Will be updated after upload completes
          originalFileName: file.name, // Store original name for duplicate detection
        };
        form.setValue('activityDocuments', [...currentFiles, tempFile], {
          shouldDirty: true,
        });
        setUploadingFileName(file.name);

        try {
          const formData = new FormData();
          formData.append('file', file);
          const { data: afterUpload } = await uploadFile.mutateAsync(formData);

          // Add originalFileName to track server-side name transformations
          const uploadedFileWithOriginal = {
            ...afterUpload,
            originalFileName: file.name,
          };

          // Replace temporary file with actual uploaded file
          const updatedFiles = form.getValues('activityDocuments') || [];

          const fileIndex = updatedFiles.findIndex(
            (f) => f.fileName === file.name && f.mediaURL === '',
          );

          if (fileIndex !== -1) {
            updatedFiles[fileIndex] = uploadedFileWithOriginal;
            form.setValue('activityDocuments', updatedFiles, {
              shouldDirty: true,
            });
          } else {
            // Fallback: just add it if we can't find the temp entry
            form.setValue(
              'activityDocuments',
              [...currentFiles, uploadedFileWithOriginal],
              { shouldDirty: true },
            );
          }
        } catch (error) {
          // Remove temporary file entry on error
          const updatedFiles = form.getValues('activityDocuments') || [];
          const filteredFiles = updatedFiles.filter(
            (f) => !(f.fileName === file.name && f.mediaURL === ''),
          );
          form.setValue('activityDocuments', filteredFiles, {
            shouldDirty: true,
          });
          toast.error(t('FAILED_TO_UPLOAD', { name: file.name }));
        } finally {
          setUploadingFileName(null);
        }
      }

      // Reset the input value to allow selecting the same files again
      event.target.value = '';
    }
  };

  const selectedPhaseId = form.watch('phaseId');
  const responsibility = form.watch('responsibility');
  const selectedPhase = useMemo(
    () => phases.find((d) => d.uuid === selectedPhaseId),
    [phases, selectedPhaseId],
  );

  useEffect(() => {
    // Wait until the selected phase resolves so a restored draft is never
    // wiped while the phase list is still loading.
    if (!selectedPhaseId || !selectedPhase) return;
    if (!selectedPhase?.isAutomatedActivity) {
      form.setValue('isAutomated', false);
    }
    if (!selectedPhase?.isRequiredLeadTime) {
      form.setValue('leadTime', '');
    }
  }, [selectedPhaseId, selectedPhase, form]);

  useEffect(() => {
    if (phaseId && phases.length > 0) {
      const phaseExists = phases.find((p) => p.uuid === phaseId);
      if (phaseExists) {
        form.setValue('phaseId', phaseId, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    }
  }, [phaseId, phases, form]);

  // Handle to add the communication data to  stored in a local state
  const handleSave = () => {
    const communicationFormData = communicationForm.getValues();
    const newCommunication: CommunicationData = {
      communicationTitle: communicationFormData?.communicationTitle || '',
      groupType: (communicationFormData?.groupType || '') as GroupType,
      groupId: communicationFormData?.groupId || [],
      beneficiaries: communicationFormData?.beneficiaries || [],
      stakeholders: communicationFormData?.stakeholders || [],
      transportId: communicationFormData?.transportId || '',
      message: communicationFormData?.message || '',
      subject: communicationFormData?.subject || '',
      audioURL: {
        mediaURL: communicationFormData?.audioURL?.mediaURL || '',
        fileName: communicationFormData?.audioURL?.fileName || '',
      },
      sessionId: communicationFormData?.sessionId || '',
      communicationId: communicationFormData?.communicationId || '',
      isScheduled: communicationFormData?.isScheduled,
      scheduleDate: communicationFormData?.scheduleDate,
      scheduleTime: communicationFormData?.scheduleTime,
      scheduledAt:
        communicationFormData?.isScheduled &&
        communicationFormData?.scheduleDate &&
        communicationFormData?.scheduleTime
          ? (() => {
              const [hours, minutes] = communicationFormData.scheduleTime
                .split(':')
                .map(Number);
              const d = new Date(communicationFormData.scheduleDate);
              d.setHours(hours, minutes, 0, 0);
              return d.toISOString();
            })()
          : undefined,
    };
    setCommunicationData([...communicationData, newCommunication]);

    communicationForm.reset(defaultCommunicationValues);
  };
  // Handle to remove the communication data from the array stored in a local state
  const handleRemove = (index: number) => {
    const updatedCommunications = communicationData.filter(
      (_, i) => i !== index,
    );
    setCommunicationData(updatedCommunications);
  };

  const handleCreateActivities = async (data: z.infer<typeof FormSchema>) => {
    isSubmittingRef.current = true;
    const manager =
      users?.data?.find((u) => u?.uuid === data.responsibility) || null;
    const { responsibility, ...rest } = data;
    const payloadData = {
      manager: manager
        ? {
            id: manager.uuid?.toString(),
            name: manager.name,
            email: manager.email,
            phone: manager.phone ?? '',
          }
        : null,
      ...rest,
    };
    let payload;
    if (communicationData?.length) {
      const activityCommunicationPayload = buildCommunicationPayloads(
        communicationData,
        appTransports,
      );
      payload = {
        ...payloadData,
        activityCommunication: activityCommunicationPayload,
      };
    } else {
      payload = payloadData;
    }
    try {
      await createActivity.mutateAsync({
        projectUUID: projectID as UUID,
        activityPayload: payload,
      });
      clearSaved();
      router.push(activitiesListPath);
    } catch (e) {
      isSubmittingRef.current = false;
      console.error('Error::', e);
    } finally {
      form.reset();
      setCommunicationData([]);
    }
  };

  const handleTemplateToggle = (nextValue: boolean) => {
    if (nextValue) {
      pendingTemplateValue.onTrue();
      templateConfirmDialog.onTrue();
      return;
    }

    form.setValue('isTemplate', false, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const confirmTemplateToggle = () => {
    if (pendingTemplateValue.value) {
      form.setValue('isTemplate', true, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
    pendingTemplateValue.onFalse();
    templateConfirmDialog.onFalse();
  };

  const cancelTemplateToggle = () => {
    pendingTemplateValue.onFalse();
    templateConfirmDialog.onFalse();
  };

  const resetForm = () => {
    form.reset(ACTIVITY_DEFAULT_VALUES);
    setSelectedTemplateId(null);
    communicationForm.reset(defaultCommunicationValues);
    addCommunicationOpen.onFalse();
    setCommunicationData([]);
  };

  const handleClearForm = () => {
    clearSaved();
    resetForm();
    // Dismiss any stale leave dialog so it can't linger over the cleared form.
    handleCancelLeave();
    setShowClearDialog(false);
  };

  useEffect(() => {
    if (!responsibility) return;

    const selectedUser = users?.data?.find((u) => u.uuid === responsibility);

    if (selectedUser && !selectedUser.email) {
      form.setError('responsibility', {
        type: 'manual',
        message: t('SELECTED_USER_HAS_NO_EMAIL'),
      });
    } else {
      form.clearErrors('responsibility');
    }
  }, [responsibility, users, form]);

  const setBasicFields = (payload: Template) => {
    const fieldMappings = {
      title: payload.title,
      description: payload.description,
      responsibility: payload.managerId,
      responsibleStation: payload.responsibleStation,
      leadTime: payload.leadTime,
      isAutomated: payload.isAutomated,
      activityDocuments: payload.activityDocuments,
    } as const;

    Object.entries(fieldMappings).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        form.setValue(key as keyof typeof fieldMappings, value, {
          shouldDirty: true,
        });
      }
    });
  };
  const setPhase = (payload: Template) => {
    if (!payload.phase?.name) return;

    const phaseId = phases.find(
      (p) => p.name.toLowerCase() === payload.phase!.name.toLowerCase(),
    )?.uuid;

    if (phaseId) {
      form.setValue('phaseId', phaseId, { shouldDirty: true });
    }
  };
  const setCategory = (payload: Template) => {
    if (!payload.category?.name) return;

    const categoryUuid = categories.find(
      (c) => c.name.toLowerCase() === payload.category!.name.toLowerCase(),
    )?.uuid;

    if (categoryUuid) {
      form.setValue('categoryId', categoryUuid, { shouldDirty: true });
    }
  };
  const setCommunications = (payload: Template) => {
    if (
      !payload.activityCommunication ||
      !Array.isArray(payload.activityCommunication) ||
      payload.activityCommunication.length === 0
    ) {
      return;
    }

    const mappedCommunications: CommunicationData[] =
      payload.activityCommunication.map((comm) =>
        mapCommunication(comm as CommunicationDetails),
      );
    setCommunicationData(mappedCommunications);
  };

  const mapCommunication = (comm: CommunicationDetails): CommunicationData => {
    const isAudioMessage =
      typeof comm.message === 'object' && comm.message !== null;

    return {
      communicationTitle: comm.communicationTitle || '',
      groupType: comm.groupType || '',
      groupId: comm.groupId ? [comm.groupId] : [],
      transportId: comm.transportId || '',
      message: isAudioMessage ? '' : comm.message || '',
      subject: comm.subject || '',
      audioURL: isAudioMessage
        ? comm.message
        : comm.audioURL || { mediaURL: '', fileName: '' },
      sessionId: comm.sessionId || '',
      communicationId: comm.communicationId || '',
    };
  };
  const handleSelectTemplate = useCallback(
    (payload: Template) => {
      hasInteracted.current = true;
      setSelectedTemplateId(payload.uuid);
      form.clearErrors();
      setBasicFields(payload);
      setPhase(payload);
      setCategory(payload);
      setCommunications(payload);
    },
    [form, phases, categories],
  );
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleCreateActivities)}
        onFocus={() => {
          hasInteracted.current = true;
        }}
      >
        <div className={`flex ${viewTemplateOpen.value ? 'gap-0' : ''}`}>
          <div
            className={`p-4 ${
              viewTemplateOpen.value ? 'w-4/5' : 'w-full'
            } transition-all`}
          >
            <div className=" mb-2 flex flex-col space-y-0">
              <Back path={activitiesListPath} />

              <div className="mt-4 flex justify-between items-center">
                <div>
                  <Heading
                    title={t('CREATE_ACTIVITY')}
                    description={t('FILL_THE_FORM_BELOW_TO_CREATE2')}
                  />
                </div>

                <div className="flex justify-end mt-8 ">
                  <div className="flex gap-2  items-center">
                    <TooltipWrapper tip={t('VIEW_TEMPLATES_TO_REUSE')}>
                      <LayoutTemplate
                        type="button"
                        onClick={viewTemplateOpen.onTrue}
                        className="w-6 h-6 text-blue-500 cursor-pointer hover:text-blue-600 transition-colors"
                      />
                    </TooltipWrapper>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-36"
                      onClick={() => setShowClearDialog(true)}
                    >
                      {tg('CLEAR')}
                    </Button>

                    <Button
                      className="w-36"
                      type="submit"
                      disabled={
                        createActivity?.isPending ||
                        uploadFile?.isPending ||
                        audioUploading.value ||
                        addCommunicationOpen.value ||
                        editCommunicationOpen.value ||
                        !!form.formState.errors.responsibility
                      }
                    >
                      {tg('ADD')}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
            <ScrollArea>
              <div className="rounded-xl border p-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => {
                      return (
                        <FormItem className="col-span-2">
                          <FormLabel required>{t('ACTIVITY_TITLE2')}</FormLabel>
                          <FormControl>
                            <FormInput
                              type="text"
                              placeholder={t('ENTER_ACTIVITY_TITLE')}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />

                  <FormField
                    control={form.control}
                    name="responsibility"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>{t('RESPONSIBILITY')}</FormLabel>
                        <DropdownSearch
                          selectedLabel={
                            users?.data?.find(
                              (item) => item.uuid === field.value,
                            )?.name
                          }
                          placeholder={t('SELECT_RESPONSIBILITY')}
                          searchPlaceholder={t('SEARCH_USERS')}
                          emptyMessage={t('NO_USER_FOUND')}
                          options={
                            users?.data.map((item) => ({
                              label: item.name,
                              value: item.uuid as string,
                              data: item,
                            })) || []
                          }
                          onSelect={(selected) => {
                            field.onChange(selected.uuid);
                          }}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="responsibleStation"
                    render={({ field }) => {
                      return (
                        <FormItem>
                          <FormLabel required>
                            {t('RESPONSIBLE_STATION')}
                          </FormLabel>
                          <FormControl>
                            <FormInput
                              type="text"
                              placeholder={t('ENTER_RESPONSIBLE_STATION')}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />
                  <FormField
                    control={form.control}
                    name="phaseId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>{t('PHASE')}</FormLabel>
                        <DropdownSearch
                          selectedLabel={
                            phases?.find(
                              (p) => p.uuid === (phaseId || field.value),
                            )?.name
                          }
                          placeholder={t('SELECT_PHASE')}
                          searchPlaceholder={t('SEARCH_PHASES')}
                          emptyMessage={t('NO_PHASE_FOUND')}
                          disabled={!!phaseId}
                          options={
                            phases?.map((p) => ({
                              label: p.name,
                              value: p.uuid,
                              data: p,
                            })) || []
                          }
                          onSelect={(selected) => {
                            field.onChange(selected.uuid);
                          }}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>{t('CATEGORY')}</FormLabel>
                        <DropdownSearch
                          selectedLabel={
                            categories?.find((c) => c.uuid === field.value)
                              ?.name
                          }
                          placeholder={t('SELECT_CATEGORY')}
                          searchPlaceholder={t('SEARCH_CATEGORIES')}
                          emptyMessage={t('NO_CATEGORY_FOUND')}
                          options={
                            categories?.map((c: any) => ({
                              label: c.name,
                              value: c.uuid,
                              data: c,
                            })) || []
                          }
                          onSelect={(selected) => {
                            field.onChange(selected.uuid);
                          }}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex items-center gap-8">
                    <FormField
                      control={form.control}
                      name="isTemplate"
                      render={({ field }) => {
                        return (
                          <FormItem className=" w-[200px]">
                            <div className="flex items-center justify-between w-full">
                              <FormLabel>{t('SAVE_AS_TEMPLATE')}</FormLabel>{' '}
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild className="-ml-4">
                                    <Info
                                      size={18}
                                      className="text-muted-foreground cursor-help hover:text-primary transition-colors"
                                    />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{t('TEMPLATE_SAVE_TOOLTIP')}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={handleTemplateToggle}
                                />
                              </FormControl>
                            </div>
                          </FormItem>
                        );
                      }}
                    />
                  </div>
                  {selectedPhase && selectedPhase?.isAutomatedActivity && (
                    <FormField
                      control={form.control}
                      name="isAutomated"
                      render={({ field }) => {
                        return (
                          <FormItem className="col-span-2">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={(checked) =>
                                  field.onChange(checked)
                                }
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal ml-2">
                              {t('IS_AUTOMATED_ACTIVITY')}
                            </FormLabel>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  )}
                  {selectedPhaseId && selectedPhase?.isRequiredLeadTime && (
                    <FormField
                      control={form.control}
                      name="leadTime"
                      render={({ field }) => {
                        const [lead, unitValue] = field.value?.split(' ') ?? [
                          '',
                          '',
                        ];
                        // Default unit to 'days' if not set
                        const unit = !unitValue ? 'days' : unitValue;
                        return (
                          <FormItem>
                            <FormLabel>{t('LEAD_TIME')}</FormLabel>
                            <div className="grid grid-cols-4">
                              <FormInput
                                type="text"
                                placeholder={t('ENTER_LEAD_TIME')}
                                className="col-span-3 rounded-r-none"
                                value={formatDigits(lead)}
                                onChange={(e) => {
                                  const newLead = toAsciiDigits(e.target.value);
                                  field.onChange(
                                    newLead ? `${newLead} ${unit}` : ` ${unit}`,
                                  );
                                }}
                              />
                              <Select
                                value={unit}
                                onValueChange={(val) => {
                                  field.onChange(
                                    lead ? `${lead} ${val}` : ` ${val}`,
                                  );
                                }}
                              >
                                <FormControl>
                                  <FormSelectTrigger
                                    value={lead ? unit : ''}
                                    className="rounded-l-none"
                                  >
                                    <SelectValue />
                                  </FormSelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {DurationData.map((item) => (
                                    <SelectItem
                                      key={item.value}
                                      value={item.value}
                                    >
                                      {item.value === 'hours'
                                        ? t('HOURS')
                                        : t('DAYS')}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />
                  )}

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => {
                      return (
                        <FormItem className="col-span-2 ">
                          <FormLabel>{tg('DESCRIPTION')}</FormLabel>
                          <FormControl>
                            <FormTextarea
                              placeholder={t('ENTER_DESCRIPTION')}
                              className=" rounded"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="activityDocuments"
                  render={({ field }) => {
                    const activityDocuments = field.value || [];
                    return (
                      <FormItem className="mt-4">
                        <FormControl>
                          <div className="relative border border-dashed rounded p-1.5">
                            <div className="absolute inset-0 flex gap-2 items-center justify-center">
                              <CloudUpload
                                size={25}
                                strokeWidth={2}
                                className="text-primary"
                              />
                              <p className="text-sm font-medium">
                                {t('DROP_FILES_TO_UPLOAD')}{' '}
                                <span className="text-primary">
                                  {t('BROWSE')}
                                </span>
                              </p>
                            </div>
                            <FormInput
                              className="opacity-0 cursor-pointer"
                              type="file"
                              multiple
                              onChange={handleFileChange}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                        <p className="text-xs text-end text-orange-500">
                          {t('FILE_VALIDATION_TEXT')}
                        </p>
                        <div className="grid sm:grid-cols-2  lg:grid-cols-3 xl:grid-cols-5 gap-4 p-2">
                          {activityDocuments?.map((file) => (
                            <div
                              key={file.fileName}
                              className="bg-white shadow-sm rounded-xl p-4 border border-gray-200 flex items-center gap-3 hover:cursor-pointer hover:bg-gray-100"
                            >
                              {uploadFile.isPending &&
                              uploadingFileName === file.fileName ? (
                                <LoaderCircle
                                  strokeWidth={2.5}
                                  className="text-green-600 animate-spin w-8 h-8"
                                />
                              ) : (
                                <FileCheck
                                  strokeWidth={2.5}
                                  className="w-8 h-8 text-green-600"
                                />
                              )}
                              <p className="text-xs  flex  items-center gap-2">
                                {file.fileName}
                              </p>
                              <X
                                strokeWidth={2.5}
                                onClick={() => {
                                  const updated = activityDocuments.filter(
                                    (f) => f.fileName !== file.fileName,
                                  );
                                  field.onChange(updated);
                                }}
                                className="cursor-pointer text-red-500 w-8 h-8"
                              />
                            </div>
                          ))}
                        </div>
                      </FormItem>
                    );
                  }}
                />
              </div>

              <Button
                type="button"
                variant="outline"
                className="border-dashed border-primary text-primary text-md w-full mt-4"
                onClick={() => {
                  addCommunicationOpen.onToggle();
                  // Scroll to communication form when opening
                  if (!addCommunicationOpen.value) {
                    setTimeout(() => {
                      communicationFormRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }, 100);
                  }
                }}
              >
                {t('ADD_COMMUNICATION')}
                {!addCommunicationOpen.value ? (
                  <Plus className="ml-2" size={16} strokeWidth={3} />
                ) : (
                  <Minus className="ml-2" size={16} strokeWidth={3} />
                )}
              </Button>
              {(addCommunicationOpen.value || editCommunicationOpen.value) && (
                <div ref={communicationFormRef}>
                  <AddCommunicationForm
                    form={communicationForm}
                    setOpen={addCommunicationOpen.setValue}
                    onSave={handleSave}
                    setLoading={audioUploading.setValue}
                    appTransports={appTransports}
                    isMultiSelect={true}
                    editMode={editCommunicationOpen}
                  />
                </div>
              )}

              <CommunicationDataCard
                form={communicationForm}
                communicationData={communicationData}
                appTransports={appTransports}
                onRemove={handleRemove}
                onEdit={handleRemove}
                setOpen={editCommunicationOpen.setValue}
                open={editCommunicationOpen.value}
              />
            </ScrollArea>
          </div>
          {viewTemplateOpen.value && (
            <div className="w-2/5">
              <ViewTemplate
                open={viewTemplateOpen.value}
                setOpen={viewTemplateOpen.setValue}
                onSelectTemplate={handleSelectTemplate}
                selectedTemplateId={selectedTemplateId}
              />
            </div>
          )}
        </div>
      </form>
      <ConfirmationDialog
        isConfirmationDialogOpen={templateConfirmDialog.value}
        onCancel={cancelTemplateToggle}
        onConfirm={confirmTemplateToggle}
        dialogTitle={t('CONFIRM_TEMPLATE')}
        dialogMessage={t('SAVE_AS_TEMPLATE_CONFIRM')}
      />
      <UnsavedChangesDialog
        open={showDialog}
        onConfirm={handleConfirmLeave}
        onCancel={handleCancelLeave}
        onDiscard={handleDiscardLeave}
        title={tg('UNSAVED_TITLE')}
        description={tg('UNSAVED_ALERT_DESCRIPTION')}
        cancelText={tg('CANCEL_TEXT')}
        discardText={tg('DISCARD_TEXT')}
        confirmText={tg('CONFIRM_TEXT')}
      />
      <UnsavedChangesDialog
        open={showClearDialog}
        onConfirm={handleClearForm}
        onCancel={() => setShowClearDialog(false)}
        title={tg('CLEAR_FORM')}
        description={tg('FORM_CLEAR_ALERT')}
        cancelText={tg('KEEP_IT')}
        confirmText={tg('CLEAR_ALL')}
      />
    </Form>
  );
}
