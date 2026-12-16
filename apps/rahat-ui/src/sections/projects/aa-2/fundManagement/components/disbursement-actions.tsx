import { UUID } from 'crypto';
import { useParams } from 'next/navigation';
import {
  ApprovalRequest,
  useApprovalFlowSettings,
  useProjectStore,
} from '@rahat-ui/query';
import { Project } from '@rahataid/sdk/project/project.types';
import { SUBJECTS } from 'apps/rahat-ui/src/constants/ability.constants';
import { ApprovalSignButtons, isCleared } from '../../approvals';
import DisburseButton from './disburse.button';

const RUNNING_STATUSES = ['STARTED', 'DISBURSED', 'PARTIALLY_DISBURSED'];

type Props = {
  groupUuid?: string;
  status?: string;
  approval?: ApprovalRequest;
  loading?: boolean;
};

export default function DisbursementActions({
  groupUuid,
  status,
  approval,
  loading,
}: Props) {
  const projectUUID = useParams().id as UUID;
  const project = useProjectStore((state) => state.singleProject) as Project;
  const flow = useApprovalFlowSettings(projectUUID);

  if (project?.type !== 'cva' || loading || flow.isLoading) return null;
  if (!flow.isEnabledFor('DISBURSEMENT')) {
    return <DisburseButton groupUuid={groupUuid} status={status} />;
  }
  if (!approval || approval.status === 'REJECTED') {
    return (
      <DisburseButton
        groupUuid={groupUuid}
        status={status}
        mode={approval ? 'request-again' : 'request'}
      />
    );
  }
  if (!isCleared(approval, flow.layerCount('DISBURSEMENT'))) {
    return (
      <ApprovalSignButtons
        projectUUID={projectUUID}
        request={approval}
        subject={SUBJECTS.FUND_MANAGEMENT}
      />
    );
  }
  if (RUNNING_STATUSES.includes(status ?? '')) return null;
  return <DisburseButton groupUuid={groupUuid} status={status} />;
}
