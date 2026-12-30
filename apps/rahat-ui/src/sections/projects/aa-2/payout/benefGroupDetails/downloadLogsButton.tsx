'use client';
import { useTranslations } from 'next-intl';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@rahat-ui/shadcn/src/components/ui/dropdown-menu';
import {
  ChevronDown,
  CloudDownload,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';

type Props = {
  onDownloadExcel: () => void;
  /** Leave out when the payout has no PDF export. */
  onDownloadPdf?: () => void;
  isDownloading?: boolean;
  className?: string;
};

export default function DownloadLogsButton({
  onDownloadExcel,
  onDownloadPdf,
  isDownloading,
  className = '',
}: Props) {
  const t = useTranslations('AA_PROJECT_WITH_CASH_TRACKER');

  const label = (
    <span className="flex items-center gap-2">
      <CloudDownload
        className={`w-4 h-4 ${isDownloading ? 'animate-spin' : ''}`}
      />
      {t('DOWNLOAD_LOGS')}
    </span>
  );

  // With only Excel available there is nothing to choose.
  if (!onDownloadPdf) {
    return (
      <Button
        className={`text-sm ${className}`}
        onClick={onDownloadExcel}
        variant="outline"
      >
        {label}
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className={`gap-2 text-sm w-56 justify-between ${className}`}
          disabled={isDownloading}
          variant="outline"
        >
          {label}
          <ChevronDown className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem className="gap-2" onClick={onDownloadPdf}>
          <FileText className="w-4 h-4" />
          {t('PDF_FILE')}
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onClick={onDownloadExcel}>
          <FileSpreadsheet className="w-4 h-4" />
          {t('EXCEL_FILE')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
