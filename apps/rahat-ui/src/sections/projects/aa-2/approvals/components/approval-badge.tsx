import { ApprovalRequest } from '@rahat-ui/query';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { useTranslations } from 'next-intl';
import {
  APPROVAL_BADGE_STYLES,
  APPROVAL_STATE_KEYS,
  approvalState,
} from './approval-status';

export function ApprovalBadge({ request }: { request?: ApprovalRequest }) {
  const t = useTranslations('APPROVALS');
  if (!request) return <span className="text-muted-foreground">-</span>;
  const state = approvalState(request);
  return (
    <Badge className={APPROVAL_BADGE_STYLES[state]}>
      {t(APPROVAL_STATE_KEYS[state] as never)}
    </Badge>
  );
}
