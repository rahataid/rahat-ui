'use client';
import { useState } from 'react';
import { UUID } from 'crypto';
import { useTranslations } from 'next-intl';
import {
  ApprovalRequest,
  useApproveRequest,
  useRejectRequest,
} from '@rahat-ui/query';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { Lock } from 'lucide-react';
import { ApprovalDecisionDialog } from './approval-decision-dialog';
import { useApprovalSigning } from './use-approval-signing';

type Props = {
  projectUUID: UUID;
  request: ApprovalRequest;
};

// Rejecting is hidden for now; set to true to bring the button back.
const SHOW_REJECT = false;

export function ApprovalSignButtons({ projectUUID, request }: Props) {
  const t = useTranslations('APPROVALS');
  const signing = useApprovalSigning(projectUUID, request);
  const approve = useApproveRequest(projectUUID);
  const reject = useRejectRequest(projectUUID);
  const [verdict, setVerdict] = useState<'approve' | 'reject' | null>(null);

  if (signing.isLoading) return null;

  const label = signing.waitingLayer?.label;
  const role = signing.waitingLayer?.role;
  if (!signing.canSign) {
    const waiting =
      label && role
        ? t('WAITING_FOR_ROLE', { label, role })
        : label
          ? t('WAITING_FOR', { label })
          : t('STATE_WAITING');

    if (signing.cannotSign) {
      return <NoPermissionNotice title={t('NO_PERMISSION')} text={waiting} />;
    }
    return (
      <Button variant="outline" disabled>
        {waiting}
      </Button>
    );
  }

  const deciding = approve.isPending || reject.isPending;
  const decide = (text: string) => {
    const done = { onSettled: () => setVerdict(null) };
    if (verdict === 'reject') {
      reject.mutate({ uuid: request.uuid, reason: text }, done);
    } else {
      approve.mutate({ uuid: request.uuid, note: text || undefined }, done);
    }
  };

  return (
    <>
      {SHOW_REJECT && (
        <Button
          variant="outline"
          className="text-red-600"
          disabled={deciding}
          onClick={() => setVerdict('reject')}
        >
          {t('REJECT')}
        </Button>
      )}
      <Button disabled={deciding} onClick={() => setVerdict('approve')}>
        {t('APPROVE_AS', { label: label ?? '' })}
      </Button>
      <ApprovalDecisionDialog
        verdict={verdict}
        layerLabel={label ?? ''}
        isPending={deciding}
        onClose={() => setVerdict(null)}
        onConfirm={decide}
      />
    </>
  );
}

function NoPermissionNotice({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-md border bg-white px-3 py-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
        <Lock size={16} />
      </span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
