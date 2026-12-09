import {
  PROJECT_SETTINGS_KEYS,
  useProjectSettingsStore,
  useSyncDisbursement,
} from '@rahat-ui/query';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@rahat-ui/shadcn/src/components/ui/alert-dialog';
import { UUID } from 'crypto';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

type SyncDisbursementButtonProps = {
  groupUuid?: string;
  status?: string;
};

export default function SyncDisbursementButton({
  groupUuid,
  status,
}: SyncDisbursementButtonProps) {
  const { id } = useParams();
  const projectId = id as UUID;
  const t = useTranslations('AA_PROJECT');
  const tg = useTranslations('GLOBAL');

  const { settings } = useProjectSettingsStore((s) => ({ settings: s.settings }));
  const chainType =
    settings?.[projectId]?.[PROJECT_SETTINGS_KEYS.CHAIN_SETTINGS]?.type;

  const sync = useSyncDisbursement(projectId);

  if (String(chainType ?? '').toLowerCase() !== 'stellar') return null;
  if (status !== 'FAILED') return null;

  const handleSync = () => {
    if (!groupUuid) return;
    sync.mutate({ groupUuid, chainType });
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={sync.isPending}>
          {sync.isPending ? t('SYNCING_DISBURSEMENT') : t('SYNC_DISBURSEMENT')}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('SYNC_DISBURSEMENT_CONFIRM_TITLE')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('SYNC_DISBURSEMENT_CONFIRM_DESC')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tg('CANCEL')}</AlertDialogCancel>
          <AlertDialogAction onClick={handleSync} disabled={sync.isPending}>
            {tg('CONFIRM')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
