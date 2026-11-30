'use client';
import { UUID } from 'crypto';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useProjectAction } from '../../projects';

export interface DashboardReportFile {
  filename: string;
  mimeType: string;
  base64: string;
}

export type DashboardReportFormat = 'xlsx' | 'pdf' | 'docx';
export type DashboardReportLocale = 'en' | 'ne';

/** A report offered by the backend, derived from enabled tabs + project data. */
export type DashboardReportSummary = {
  id: string;
  title: string;
  formats: DashboardReportFormat[];
};

/** Report list plus the English strings needing UI-supplied translations. */
export type DashboardReportCatalog = {
  reports: DashboardReportSummary[];
  labels: string[];
};

/**
 * Ask the AA microservice which dashboard reports are available. The backend
 * owns the catalog, enabled-tab gating and availability checks.
 */
export const useListDashboardReports = (projectUUID: UUID) => {
  const q = useProjectAction();

  return useQuery({
    queryKey: ['aa.dashboard.listReports', projectUUID],
    queryFn: async (): Promise<DashboardReportCatalog> => {
      const response = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.jobs.dashboard.listReports',
          payload: {},
        },
      });
      const reports = response?.data?.reports;
      const labels = response?.data?.labels;
      return {
        reports: Array.isArray(reports) ? reports : [],
        labels: Array.isArray(labels) ? labels : [],
      };
    },
  });
};

/**
 * Ask the AA microservice to build one dashboard report file. The backend is
 * the source of truth: it derives the rows from stats, the caller only picks
 * the reports, format and language of the generated file.
 */
export const useExportDashboardReport = () => {
  const q = useProjectAction();

  return useMutation({
    mutationFn: async ({
      projectUUID,
      reportIds,
      format,
      locale,
      translations,
    }: {
      projectUUID: UUID;
      reportIds: string[];
      format: DashboardReportFormat;
      locale?: DashboardReportLocale;
      translations?: Record<string, string>;
    }) => {
      const mutate = await q.mutateAsync({
        uuid: projectUUID,
        data: {
          action: 'aa.jobs.dashboard.exportReport',
          payload: { reportIds, format, locale, translations },
        },
      });
      return mutate.data as DashboardReportFile;
    },
  });
};
