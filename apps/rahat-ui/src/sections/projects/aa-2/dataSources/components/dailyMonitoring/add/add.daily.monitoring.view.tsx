import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { Form } from '@rahat-ui/shadcn/src/components/ui/form';
import { useParams, useRouter } from 'next/navigation';
import * as React from 'react';

import {
  useCreateDailyMonitoring,
  useProjectInfo,
  useSources,
} from '@rahat-ui/query';
import { ScrollArea } from '@rahat-ui/shadcn/src/components/ui/scroll-area';
import { HeaderWithBack, UnsavedChangesDialog } from 'apps/rahat-ui/src/common';
import ConfirmationDialog from 'apps/rahat-ui/src/common/confirmationDialog';
import { useUnsavedChanges } from 'apps/rahat-ui/src/hooks/useUnsavedChanges';
import { useSessionFormStorage } from 'apps/rahat-ui/src/hooks/useSessionFormStorage';
import { UUID } from 'crypto';
import { Plus } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import SelectFormField from '../select.form.field';
import { getStationTitle } from 'apps/rahat-ui/src/utils/getStationTitle';
import AddAnotherDataSource from './add.another.data.source';
import { fieldLabels } from 'apps/rahat-ui/src/utils/fieldLabelValidation';
import { useTranslations } from 'next-intl';
import { normalizeNumeralsPreprocessor } from 'apps/rahat-ui/src/utils/i18n/numeral';
const fields = ['todayGLOFAS', 'days3', 'days5'] as const;

const numeralString = () =>
  z.preprocess(normalizeNumeralsPreprocessor, z.string().optional());

export default function AddDailyMonitoring() {
  const t = useTranslations('AA_PROJECT');
  const g = useTranslations('GLOBAL');
  const params = useParams();
  const projectId = params.id as UUID;
  const router = useRouter();
  const [showClearDialog, setShowClearDialog] = React.useState(false);

  const { data: sources } = useSources(projectId, {});
  const { data: projectInfo } = useProjectInfo(projectId);

  const riverBasins = React.useMemo(
    () =>
      sources?.map((source: any) => ({
        label: source.riverBasin,
        value: source.riverBasin,
      })),
    [sources],
  );

  const dailyMonitoringListPath = `/projects/aa/${projectId}/data-sources?tab=dailyMonitoring`;

  const createDailyMonitoring = useCreateDailyMonitoring();
  const hasInteracted = React.useRef(false);
  const isRestored = React.useRef(false);
  const isSubmittingRef = React.useRef(false);

  const anotherDataSourceSchema = {
    source: '',
  };

  const FormSchema = z.object({
    riverBasin: z.string().min(1, { message: t('PLEASE_SELECT_RIVER_BASIN') }),
    dataSource: z.array(
      z
        .object({
          source: z.string().min(1, { message: t('PLEASE_SELECT_A_SOURCE') }),
          //DHM
          forecast: z.string().optional(),
          //DHM - 3 Days Flood Forecast Bulletin
          today: numeralString(),
          tomorrow: numeralString(),
          dayAfterTomorrow: numeralString(),
          //DHM - 3 Days Rainfall Forecast Bulletin
          todayAfternoon: numeralString(),
          todayNight: numeralString(),
          tomorrowAfternoon: numeralString(),
          tomorrowNight: numeralString(),
          dayAfterTomorrowAfternoon: numeralString(),
          dayAfterTomorrowNight: numeralString(),
          //DHM - Realtime Monitoring (River Watch)
          waterLevel: numeralString(),

          //DHM - NWP
          hours24NWP: numeralString(),
          hours48: numeralString(),
          hours72NWP: numeralString(),
          // NCMRWF Accumulated
          heavyRainfallForecastInKarnaliBasin: numeralString(),
          hours24: numeralString(),
          hours72: numeralString(),
          hours168: numeralString(),
          // NCMRWF Deterministic & Probabilistic
          extremeWeatherOutlook: numeralString(),
          deterministicsPredictionSystem: numeralString(),
          probabilisticPredictionSystem: numeralString(),
          // GLOFAS
          todayGLOFAS: numeralString(),
          days3: numeralString(),
          days5: numeralString(),
          inBetweenTodayUntil7DaysIsThereAnyPossibilityOfPeak: numeralString(),
          //Flash Flood Risk Monitoring
          status: z.string().optional(),

          //gauge Reading
          gaugeReading: numeralString(),
          station: z.string().optional(),
          gaugeForecast: numeralString(),
        })
        .superRefine((data, ctx) => {
          const validateFields = (fields: (keyof typeof data)[]) => {
            for (const field of fields) {
              const value = data[field];
              if (!value || value.trim() === '') {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: [field],
                  message: t('FIELD_IS_REQUIRED', {
                    field: fieldLabels[field] ? t(fieldLabels[field]) : field,
                  }),
                });
              }
            }
          };

          switch (data.source) {
            case 'DHM':
              if (!data.forecast || data.forecast.trim() === '') {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ['forecast'],
                  message: t('PLEASE_SELECT_A_FORECAST_TYPE'),
                });
                return;
              }

              switch (data.forecast) {
                case '3 Days Flood Forecast Bulletin':
                  validateFields(['today', 'tomorrow', 'dayAfterTomorrow']);
                  break;
                case '3 Days Rainfall Forecast Bulletin':
                  validateFields([
                    'todayAfternoon',
                    'todayNight',
                    'tomorrowAfternoon',
                    'tomorrowNight',
                    'dayAfterTomorrowAfternoon',
                    'dayAfterTomorrowNight',
                  ]);
                  break;
                case 'Realtime Monitoring (River Watch)':
                  validateFields(['waterLevel']);

                  if (
                    data.waterLevel === undefined ||
                    data.waterLevel === null ||
                    data.waterLevel === '' ||
                    isNaN(Number(data.waterLevel)) ||
                    Number(data.waterLevel) <= 0
                  ) {
                    ctx.addIssue({
                      code: z.ZodIssueCode.custom,
                      path: ['waterLevel'],
                      message: t('WATER_LEVEL_MUST_BE_POSITIVE'),
                    });
                  } else if (!/^\d+(\.\d+)?$/.test(String(data.waterLevel))) {
                    ctx.addIssue({
                      code: z.ZodIssueCode.custom,
                      path: ['waterLevel'],
                      message: t('WATER_LEVEL_MUST_BE_VALID_DECIMAL'),
                    });
                  }

                  break;
                case 'NWP':
                  validateFields(['hours24NWP', 'hours48', 'hours72NWP']);
                  break;
                default:
                  break;
              }
              break;

            case 'NCMRWF Accumulated':
              validateFields([
                'heavyRainfallForecastInKarnaliBasin',
                'hours24',
                'hours72',
                'hours168',
              ]);
              break;

            case 'NCMRWF Deterministic & Probabilistic':
              validateFields([
                'extremeWeatherOutlook',
                'deterministicsPredictionSystem',
                'probabilisticPredictionSystem',
              ]);
              break;

            case 'GLOFAS':
              validateFields([
                'todayGLOFAS',
                'days3',
                'days5',
                'inBetweenTodayUntil7DaysIsThereAnyPossibilityOfPeak',
              ]);

              fields.forEach((field) => {
                const value = data[field];

                if (
                  value === undefined ||
                  value === null ||
                  value === '' ||
                  isNaN(Number(value)) ||
                  Number(value) <= 0
                ) {
                  ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: [field],
                    message: t('FIELD_MUST_BE_POSITIVE_NUMBER', {
                      field: fieldLabels[field] ? t(fieldLabels[field]) : field,
                    }),
                  });
                } else if (!/^\d+(\.\d+)?$/.test(String(value))) {
                  ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: [field],
                    message: t('FIELD_MUST_BE_VALID_DECIMAL_NUMBER', {
                      field: fieldLabels[field] ? t(fieldLabels[field]) : field,
                    }),
                  });
                }
              });

              break;

            case 'Flash Flood Risk Monitoring':
              validateFields(['status']);
              break;

            case 'Gauge Reading':
              validateFields(['gaugeReading', 'station', 'gaugeForecast']);
              if (
                data.gaugeReading === undefined ||
                data.gaugeReading === null ||
                data.gaugeReading === '' ||
                isNaN(Number(data.gaugeReading)) ||
                Number(data.gaugeReading) <= 0
              ) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ['gaugeReading'],
                  message: t('GAUGE_READING_MUST_BE_POSITIVE'),
                });
              } else if (!/^\d+(\.\d+)?$/.test(String(data.gaugeReading))) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ['gaugeReading'],
                  message: t('GAUGE_READING_LEVEL_MUST_BE_NUMBER'),
                });
              }
              break;
          }
        }),
    ),
  });

  type FormValues = z.infer<typeof FormSchema>;
  const DEFAULT_FORM_VALUES: FormValues = {
    riverBasin: '',
    // Pre-seed one row so `dataSource.0.source` defaults to '' instead of
    // undefined — otherwise Zod's base type check fails before the custom
    // PLEASE_SELECT_A_SOURCE message runs, surfacing its untranslated
    // built-in "Required" fallback on first submit.
    dataSource: [anotherDataSourceSchema],
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: DEFAULT_FORM_VALUES,
  });

  const { loadSaved, saveData, clearSaved } = useSessionFormStorage<FormValues>(
    {
      key: 'daily_monitoring_draft',
      projectId: projectId as string,
      defaultValue: DEFAULT_FORM_VALUES,
    },
  );

  React.useEffect(() => {
    if (isRestored.current || !projectId) return;
    const saved = loadSaved();
    if (saved && Object.keys(saved).length > 0) {
      form.reset(saved);
    }
    isRestored.current = true;
  }, [projectId]);

  const hasUnsavedChanges =
    !isSubmittingRef.current &&
    hasInteracted.current &&
    form.formState.isDirty;

  const {
    showDialog,
    handleConfirmLeave,
    handleCancelLeave,
    handleDiscardLeave,
  } = useUnsavedChanges({
    hasUnsavedChanges,
    onConfirm: () => {
      saveData(form.getValues());
    },
    onDiscard: () => {
      clearSaved();
    },
  });

  const {
    fields: anotherDataSourceFields,
    append: anotherDataSourceAppend,
    remove: anotherDataSourceRemove,
  } = useFieldArray({
    control: form.control,
    name: 'dataSource',
  });

  const handleCreateBulletin = async (data: z.infer<typeof FormSchema>) => {
    const dataPayload = [];
    for (const item of data.dataSource) {
      switch (item.source) {
        case 'DHM':
          switch (item?.forecast) {
            case '3 Days Flood Forecast Bulletin':
              dataPayload.push({
                source: item.source,
                forecast: item?.forecast,
                today: item?.today,
                tomorrow: item?.tomorrow,
                dayAfterTomorrow: item?.dayAfterTomorrow,
              });
              break;
            case '3 Days Rainfall Forecast Bulletin':
              dataPayload.push({
                source: item.source,
                forecast: item?.forecast,
                todayAfternoon: item?.todayAfternoon,
                todayNight: item?.todayNight,
                tomorrowAfternoon: item?.tomorrowAfternoon,
                tomorrowNight: item?.tomorrowNight,
                dayAfterTomorrowAfternoon: item?.dayAfterTomorrowAfternoon,
                dayAfterTomorrowNight: item?.dayAfterTomorrowNight,
              });
              break;
            case 'Realtime Monitoring (River Watch)':
              dataPayload.push({
                source: item.source,
                forecast: item?.forecast,
                waterLevel: item?.waterLevel,
              });
              break;
            case 'NWP':
              dataPayload.push({
                source: item.source,
                forecast: item?.forecast,
                hours24NWP: item?.hours24NWP,
                hours48: item?.hours48,
                hours72NWP: item?.hours72NWP,
              });
              break;
            default:
              break;
          }
          break;
        case 'NCMRWF Accumulated':
          dataPayload.push({
            source: item.source,
            heavyRainfallForecastInKarnaliBasin:
              item?.heavyRainfallForecastInKarnaliBasin,
            hours24: item?.hours24,
            hours72: item?.hours72,
            hours168: item?.hours168,
          });
          break;
        case 'NCMRWF Deterministic & Probabilistic':
          dataPayload.push({
            source: item.source,
            extremeWeatherOutlook: item?.extremeWeatherOutlook,
            deterministicsPredictionSystem:
              item?.deterministicsPredictionSystem,
            probabilisticPredictionSystem: item?.probabilisticPredictionSystem,
          });
          break;
        case 'GLOFAS':
          dataPayload.push({
            source: item.source,
            todayGLOFAS: item?.todayGLOFAS,
            days3: item?.days3,
            days5: item?.days5,
            inBetweenTodayUntil7DaysIsThereAnyPossibilityOfPeak:
              item?.inBetweenTodayUntil7DaysIsThereAnyPossibilityOfPeak,
          });
          break;
        case 'Flash Flood Risk Monitoring':
          dataPayload.push({
            source: item.source,
            status: item?.status,
          });
          break;
        case 'Gauge Reading':
          dataPayload.push({
            source: item.source,
            gaugeReading: item?.gaugeReading,
            station: item?.station,
            gaugeForecast: item?.gaugeForecast,
          });
          break;
        default:
          break;
      }
    }
    const payload = {
      riverBasin: data.riverBasin,
      data: dataPayload,
    };
    isSubmittingRef.current = true;
    try {
      await createDailyMonitoring.mutateAsync({
        projectUUID: projectId,
        monitoringPayload: payload,
      });
    } catch (e) {
      isSubmittingRef.current = false;
      console.error('Create Bulletin Error::', e);
    }
  };

  const handleClearForm = () => {
    form.reset();
    // router.push(dailyMonitoringListPath);
    setShowClearDialog(false);
  };

  React.useEffect(() => {
    if (createDailyMonitoring.isSuccess) {
      clearSaved();
      form.reset();
      router.push(dailyMonitoringListPath);
    }
  }, [createDailyMonitoring.isSuccess]);

  return (
    <div className="px-4 py-2">
      <HeaderWithBack
        title={t('ADD_DAILY_MONITORING')}
        subtitle={t('FILL_THE_FORM_BELOW_TO_ADD')}
        path={`/projects/aa/${projectId}/data-sources?tab=dailyMonitoring`}
      />
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(handleCreateBulletin)}
          onFocus={() => {
            hasInteracted.current = true;
          }}
        >
          <ScrollArea className="h-[calc(100vh-240px)]">
            <div className="grid grid-cols-2 gap-4">
              <SelectFormField
                form={form}
                name="riverBasin"
                required
                label={getStationTitle(projectInfo?.value?.project_type, g) || ''}
                placeholder={g('SELECT_PLACEHOLDER', {
                  name: getStationTitle(projectInfo?.value?.project_type, g),
                })}
                selectItems={riverBasins}
                className="mx-2"
              />
            </div>

            {anotherDataSourceFields.length === 0 ? (
              <AddAnotherDataSource
                key={0}
                form={form}
                index={0}
                showRemoveButton={false}
              />
            ) : (
              anotherDataSourceFields.map((_, index) => (
                <AddAnotherDataSource
                  key={index}
                  form={form}
                  index={index}
                  onClose={() => anotherDataSourceRemove(index)}
                  showRemoveButton={anotherDataSourceFields.length > 1}
                />
              ))
            )}

            <Button
              type="button"
              variant="outline"
              className="border-dashed border-primary text-primary text-sm w-full mt-2"
              onClick={() => anotherDataSourceAppend(anotherDataSourceSchema)}
            >
              {t('ADD_DATA_SOURCE')}
              <Plus className="ml-2" size={16} strokeWidth={3} />
            </Button>
          </ScrollArea>

          <div className="flex justify-end w-full gap-2 mt-0">
            <Button
              type="button"
              variant="secondary"
              className="bg-red-100 text-red-600 w-36"
              onClick={() => setShowClearDialog(true)}
            >
              {t('CLEAR')}
            </Button>
            <Button type="submit" className="w-32">
              {t('ADD')}
            </Button>
          </div>
        </form>
      </Form>

      <UnsavedChangesDialog
        open={showDialog}
        onConfirm={handleConfirmLeave}
        onCancel={handleCancelLeave}
        onDiscard={handleDiscardLeave}
        title={g('UNSAVED_TITLE')}
        description={g('UNSAVED_ALERT_DESCRIPTION')}
        cancelText={g('CANCEL_TEXT')}
        discardText={g('DISCARD_TEXT')}
        confirmText={g('CONFIRM_TEXT')}
      />
      <ConfirmationDialog
        isConfirmationDialogOpen={showClearDialog}
        onCancel={() => setShowClearDialog(false)}
        onConfirm={handleClearForm}
        dialogTitle={g('CLEAR_FORM')}
        dialogMessage={g('FORM_CLEAR_ALERT')}
        confirmLabel={g('CLEAR_ALL')}
      />
    </div>
  );
}
