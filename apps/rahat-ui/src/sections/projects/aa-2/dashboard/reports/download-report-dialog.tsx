'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useMessages, useTranslations } from 'next-intl';
import { UUID } from 'crypto';
import { CloudDownload } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  DashboardReportFormat,
  DashboardReportLocale,
  DashboardReportSummary,
  useExportDashboardReport,
  useListDashboardReports,
} from '@rahat-ui/query';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { Checkbox } from '@rahat-ui/shadcn/src/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@rahat-ui/shadcn/src/components/ui/dialog';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';
import { buildReportTranslations } from '../../../../../utils/i18n/report-translations';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@rahat-ui/shadcn/src/components/ui/select';
type Props = {
  projectId: UUID;
};

// Backend IDs stay the source of truth; map them to translated labels so the
// options follow the selected locale.
const REPORT_TITLE_KEYS = {
  overview: 'PROJECT_OVERVIEW',
  'activity-overview': 'ACTIVITY_OVERVIEW',
  'beneficiary-demographics': 'BENEFICIARY_DEMOGRAPHICS',
  'flood-survey-data': 'FLOOD_SURVEY_DATA',
  'heatwave-survey-data': 'HEATWAVE_SURVEY_DATA',
  'token-stats': 'TOKEN_STATS',
  'access-inclusion': 'ACCESS_&_INCLUSION',
  'communication-outreach': 'COMMUNICATION_OUTREACH',
  flood26Demographics: 'FLOOD_2026_HOUSEHOLD_DEMOGRAPHICS',
  flood26Livelihood: 'FLOOD_2026_LIVELIHOOD',
  flood26Housing: 'FLOOD_2026_HOUSING',
  flood26Exposure: 'FLOOD_2026_DISASTER_EXPOSURE',
  flood26Preparedness: 'FLOOD_2026_PREPAREDNESS',
} as const;

const formatLabel = (
  format: DashboardReportFormat,
  t: (key: string) => string,
) => {
  if (format === 'xlsx') return t('EXCEL_XLSX');
  if (format === 'pdf') return t('PDF_FILE');
  return t('WORD_DOCX');
};

export default function DownloadReportDialog({ projectId }: Props) {
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');
  const messages = useMessages();
  const uiLocale = useLocale();
  const locale: DashboardReportLocale = uiLocale.startsWith('ne') ? 'ne' : 'en';

  // English source strings are only needed for a Nepali export. Load them as
  // a separate chunk so English users don't download the second dictionary.
  const [englishMessages, setEnglishMessages] = useState<Record<
    string,
    unknown
  > | null>(null);
  useEffect(() => {
    if (locale === 'en') return;
    let active = true;
    void import('../../../../../../messages/en.json').then((module) => {
      if (active) setEnglishMessages(module.default as Record<string, unknown>);
    });
    return () => {
      active = false;
    };
  }, [locale]);

  const reportTitle = (report: DashboardReportSummary) => {
    const key = REPORT_TITLE_KEYS[report.id as keyof typeof REPORT_TITLE_KEYS];
    return key ? t(key) : report.title;
  };

  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [format, setFormat] = useState<DashboardReportFormat>('xlsx');
  const exportReport = useExportDashboardReport();

  const { data: catalog, isLoading } = useListDashboardReports(projectId);
  const availableReports = catalog?.reports ?? [];

  // The AA service sends every label it may render, including values that
  // originate in the DB. Reply with only those translations from UI messages.
  const translations = useMemo(
    () =>
      locale === 'ne' && englishMessages
        ? buildReportTranslations(
            englishMessages,
            messages as Record<string, unknown>,
            catalog?.labels ?? [],
          )
        : undefined,
    [locale, englishMessages, messages, catalog?.labels],
  );

  // Start with the first available report, as the old single-select did.
  const initialized = useRef(false);
  useEffect(() => {
    if (initialized.current || !availableReports.length) return;
    initialized.current = true;
    setSelectedIds(availableReports.slice(0, 1).map((report) => report.id));
  }, [availableReports]);

  const selectedReports = useMemo(
    () => availableReports.filter((report) => selectedIds.includes(report.id)),
    [availableReports, selectedIds],
  );

  // A format is only offered when every selected report supports it.
  const availableFormats = selectedReports.length
    ? selectedReports[0].formats.filter((option) =>
        selectedReports.every((report) => report.formats.includes(option)),
      )
    : [];
  const effectiveFormat = availableFormats.includes(format)
    ? format
    : availableFormats[0];

  const resetForm = () => {
    setSelectedIds(availableReports.slice(0, 1).map((report) => report.id));
    setFormat('xlsx');
  };

  const toggleReport = (id: string, checked: boolean) => {
    const next = checked
      ? [...selectedIds.filter((value) => value !== id), id]
      : selectedIds.filter((value) => value !== id);
    // Keep the catalog order so the combined file reads like the dashboard tabs.
    setSelectedIds(
      availableReports
        .filter((report) => next.includes(report.id))
        .map((report) => report.id),
    );
  };

  const handleDownload = async () => {
    if (!selectedReports.length || !effectiveFormat) return;

    try {
      const file = await exportReport.mutateAsync({
        projectUUID: projectId,
        reportIds: selectedReports.map((report) => report.id),
        format: effectiveFormat,
        locale,
        translations,
      });

      const bytes = Uint8Array.from(atob(file.base64), (character) =>
        character.charCodeAt(0),
      );
      const blob = new Blob([bytes], {
        type: file.mimeType || 'application/octet-stream',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setOpen(false);
      resetForm();
    } catch (error: any) {
      const code = error?.response?.data?.code;
      const message =
        code === 'DASHBOARD_REPORT_NO_DATA'
          ? t('NO_DATA_IN_REPORT')
          : error?.response?.data?.message ||
            error?.message ||
            t('DOWNLOAD_REPORT_FAILED');
      toast.error(message);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="shadow-md text-[clamp(11px,1vw,14px)] h-[clamp(28px,3vw,36px)] px-2 sm:px-3"
        >
          <CloudDownload size={16} className="mr-1" />
          {t('DOWNLOAD_REPORT')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('DOWNLOAD_REPORT')}</DialogTitle>
          <DialogDescription>
            {t('DOWNLOAD_REPORT_DESCRIPTION')}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">{tg('LOADING')}</p>
        ) : availableReports.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('NO_REPORTS_AVAILABLE')}
          </p>
        ) : (
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t('SELECT_REPORT')}</Label>
              <div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
                {availableReports.map((report) => {
                  const checked = selectedIds.includes(report.id);
                  return (
                    <div key={report.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`dashboard-report-${report.id}`}
                        checked={checked}
                        onCheckedChange={(value) =>
                          toggleReport(report.id, value === true)
                        }
                      />
                      <Label
                        htmlFor={`dashboard-report-${report.id}`}
                        className="cursor-pointer font-normal"
                      >
                        {reportTitle(report)}
                      </Label>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dashboard-report-format">
                {t('SELECT_FORMAT')}
              </Label>
              <Select
                value={effectiveFormat}
                onValueChange={(value) =>
                  setFormat(value as DashboardReportFormat)
                }
              >
                <SelectTrigger id="dashboard-report-format">
                  <SelectValue placeholder={t('SELECT_FORMAT')} />
                </SelectTrigger>
                <SelectContent>
                  {availableFormats.map((option) => (
                    <SelectItem key={option} value={option}>
                      {formatLabel(option, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            {tg('CANCEL')}
          </Button>
          <Button
            type="button"
            onClick={handleDownload}
            disabled={
              !selectedReports.length ||
              !effectiveFormat ||
              (locale === 'ne' && !translations) ||
              exportReport.isPending
            }
          >
            <CloudDownload
              size={16}
              className={`mr-1 ${exportReport.isPending ? 'animate-spin' : ''}`}
            />
            {t('DOWNLOAD_REPORT')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
