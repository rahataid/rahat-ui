import { useDisburseChain, useProjectStore } from '@rahat-ui/query';
import { useTranslations } from 'next-intl';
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
import { Project } from '@rahataid/sdk/project/project.types';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@rahat-ui/shadcn/src/components/ui/tooltip';
import { Can } from 'apps/rahat-ui/src/components/can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';

export type DisburseButtonMode = 'disburse' | 'request' | 'request-again';

type DisburseButtonProps = {
  groupUuid?: string;
  status?: string;
  mode?: DisburseButtonMode;
};

export default function DisburseButton({
  groupUuid,
  status,
  mode = 'disburse',
}: DisburseButtonProps) {
  const ta = useTranslations('APPROVALS');
  const { id } = useParams();
  const projectId = id as UUID;
  const project = useProjectStore((state) => state.singleProject) as Project;
  const disburse = useDisburseChain(projectId);
  if (project?.type !== 'cva') return null;

  const isDisbursed = status === 'DISBURSED';
  // Individual fund: hide once it has been disbursed
  if (groupUuid && isDisbursed) return null;

  const requesting = mode !== 'disburse';

  const handleDisburse = () => {
    disburse.mutate({
      dName: `disburse-${new Date().toISOString()}`,
      groups: groupUuid ? [groupUuid] : [],
      ...(requesting ? { requestApproval: true } : {}),
    });
  };

  const requestLabel =
    mode === 'request-again'
      ? ta('SEND_FOR_APPROVAL_AGAIN')
      : ta('SEND_FOR_APPROVAL');
  const buttonLabel = requesting
    ? requestLabel
    : disburse.isPending
    ? 'Disbursing...'
    : groupUuid
    ? 'Disburse'
    : 'Disburse All';

  // CASL check: 'manage' (on Fund Management or All) allows both buttons;
  // single fund needs 'disburse', Disburse All needs 'disburse all'.
  return (
    <Can
      action={groupUuid ? ACTIONS.DISBURSE : ACTIONS.DISBURSE_ALL}
      subject={SUBJECTS.FUND_MANAGEMENT}
    >
      <AlertDialog>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <AlertDialogTrigger asChild>
                  <Button disabled={disburse.isPending || isDisbursed}>
                    {buttonLabel}
                  </Button>
                </AlertDialogTrigger>
              </span>
            </TooltipTrigger>
            {isDisbursed && (
              <TooltipContent>Already completed disbursement</TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {requesting ? ta('SEND_FOR_APPROVAL_TITLE') : 'Disburse fund?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {requesting
                ? ta('SEND_FOR_APPROVAL_DESCRIPTION')
                : 'Fund will be disbursed. Are you sure you want to proceed?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {requesting ? ta('CANCEL') : 'Cancel'}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDisburse}
              disabled={disburse.isPending}
            >
              {requesting ? requestLabel : 'Confirm'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Can>
  );
}
