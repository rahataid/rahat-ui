import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@rahat-ui/shadcn/components/dialog';
import { Button } from '@rahat-ui/shadcn/components/button';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';
import { Textarea } from '@rahat-ui/shadcn/src/components/ui/textarea';
import { useTranslations } from 'next-intl';

type Props = {
  verdict: 'approve' | 'reject' | null;
  layerLabel: string;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (text: string) => void;
};

export function ApprovalDecisionDialog({
  verdict,
  layerLabel,
  isPending,
  onClose,
  onConfirm,
}: Props) {
  const t = useTranslations('APPROVALS');
  const [text, setText] = useState('');
  const rejecting = verdict === 'reject';
  const missingReason = rejecting && !text.trim();

  const close = () => {
    setText('');
    onClose();
  };

  return (
    <Dialog open={!!verdict} onOpenChange={(isOpen) => !isOpen && close()}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>
            {rejecting
              ? t('REJECT_TITLE')
              : t('APPROVE_TITLE', { label: layerLabel })}
          </DialogTitle>
          <DialogDescription>
            {rejecting ? t('REJECT_DESCRIPTION') : t('APPROVE_DESCRIPTION')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="approval-decision-text">
            {rejecting ? t('REASON_LABEL') : t('NOTE_LABEL')}
          </Label>
          <Textarea
            id="approval-decision-text"
            value={text}
            maxLength={500}
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={isPending}>
            {t('CANCEL')}
          </Button>
          <Button
            variant={rejecting ? 'destructive' : 'default'}
            disabled={isPending || missingReason}
            onClick={() => {
              onConfirm(text.trim());
              setText('');
            }}
          >
            {rejecting ? t('REJECT') : t('APPROVE')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
