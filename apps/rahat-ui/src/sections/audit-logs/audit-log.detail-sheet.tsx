'use client';

import { isForbiddenError, useAuditLog } from '@rahat-ui/query';
import { Badge } from '@rahat-ui/shadcn/components/badge';
import { Button } from '@rahat-ui/shadcn/components/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@rahat-ui/shadcn/components/collapsible';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@rahat-ui/shadcn/components/sheet';
import { Skeleton } from '@rahat-ui/shadcn/components/skeleton';
import { AuditLogDetail } from '@rahat-ui/types';
import { format } from 'date-fns';
import { AlertTriangle, ChevronRight, Copy, CopyCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { ReactNode, useEffect, useState } from 'react';
import AuditLogStatusBadge from './audit-log.status-badge';
import { EXACT_TIME_FORMAT, useActorLabel } from './useAuditLogColumns';
import { entityHref } from './utils/entityHref';

type Props = {
  uuid: string | null;
  onClose: () => void;
};

export default function AuditLogDetailSheet({ uuid, onClose }: Props) {
  const t = useTranslations('AUDIT_LOGS');
  const { data: log, isLoading, error } = useAuditLog(uuid);

  return (
    <Sheet open={!!uuid} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[560px] overflow-y-auto"
      >
        <SheetHeader className="mb-4">
          <SheetTitle>{log?.actionLabel || t('DETAIL_TITLE')}</SheetTitle>
          {log && (
            <SheetDescription>
              {format(new Date(log.occurredAt), EXACT_TIME_FORMAT)}
            </SheetDescription>
          )}
        </SheetHeader>

        {isLoading && <DetailSkeleton />}
        {error && (
          <p className="text-sm text-destructive">
            {isForbiddenError(error) ? t('LOAD_DETAIL_ERROR') : error.message}
          </p>
        )}
        {log && <DetailBody log={log} />}
      </SheetContent>
    </Sheet>
  );
}

function DetailBody({ log }: { log: AuditLogDetail }) {
  const t = useTranslations('AUDIT_LOGS');
  const actorLabel = useActorLabel();
  const href = entityHref(log.entityType, log.entityId);

  return (
    <div className="space-y-5 text-sm">
      <Section title={t('WHO')}>
        <Row label={t('USER')}>{actorLabel(log)}</Row>
        <Row label={t('ACTOR_TYPE')}>{t(`ACTOR_${log.actorType}`)}</Row>
        {log.actorRoles?.length > 0 && (
          <Row label={t('ROLES')}>
            <div className="flex flex-wrap gap-1">
              {log.actorRoles.map((r) => (
                <Badge key={r} variant="secondary" className="font-normal">
                  {r}
                </Badge>
              ))}
            </div>
          </Row>
        )}
        {log.impersonatedBy && (
          <Row label={t('IMPERSONATED_BY')}>{log.impersonatedBy}</Row>
        )}
      </Section>

      <Section title={t('WHAT')}>
        <Row label={t('ACTION')}>{log.actionLabel || '—'}</Row>
        <Row label={t('MODULE')}>{log.module || '—'}</Row>
        <Row label={t('DETAILS')}>{log.summary || '—'}</Row>
        <Row label={t('RAW_ACTION')}>
          <code className="break-all text-xs">{log.action}</code>
        </Row>
        {(log.method || log.path) && (
          <Row label={t('ENDPOINT')}>
            <code className="break-all text-xs">
              {log.method} {log.path}
            </code>
          </Row>
        )}
        <Row label={t('PROJECT')}>{log.projectName || '—'}</Row>
        {(log.entityType || log.entityId) && (
          <Row label={t('ENTITY')}>
            <span className="break-all">
              {log.entityType && (
                <span className="text-muted-foreground">
                  {log.entityType} ·{' '}
                </span>
              )}
              {href ? (
                <Link href={href} className="text-primary hover:underline">
                  {log.entityId}
                </Link>
              ) : (
                log.entityId || '—'
              )}
            </span>
          </Row>
        )}
        {log.resultRef && <Row label={t('RESULT_REF')}>{log.resultRef}</Row>}
      </Section>

      <Section title={t('OUTCOME')}>
        <Row label={t('STATUS')}>
          <div className="flex items-center gap-2">
            <AuditLogStatusBadge outcome={log.outcome} />
            {log.statusCode && (
              <span className="text-muted-foreground">
                {t('STATUS_CODE', { code: log.statusCode })}
              </span>
            )}
          </div>
        </Row>
        {log.errorMessage && (
          <Row label={t('ERROR')}>
            <span className="text-destructive break-words">
              {log.errorMessage}
            </span>
          </Row>
        )}
        {log.errorCode && (
          <Row label={t('ERROR_CODE')}>
            <code className="text-xs">{log.errorCode}</code>
          </Row>
        )}
        {log.durationMs != null && (
          <Row label={t('DURATION')}>
            {t('DURATION_MS', { ms: log.durationMs })}
          </Row>
        )}
      </Section>

      <Section title={t('REQUEST')}>
        {log.requestId && (
          <Row label={t('REQUEST_ID')}>
            <CopyValue value={log.requestId} />
          </Row>
        )}
        <Row label={t('IP')}>{log.ip || '—'}</Row>
        <Row label={t('USER_AGENT')}>
          <span className="break-all text-xs">{log.userAgent || '—'}</span>
        </Row>
      </Section>

      {log.file && (
        <Section title={t('FILE')}>
          <Row label={t('FILE_NAME')}>{log.file.originalname || '—'}</Row>
          {log.file.size != null && (
            <Row label={t('FILE_SIZE')}>{formatBytes(log.file.size)}</Row>
          )}
        </Section>
      )}

      <Section title={t('PAYLOAD')}>
        <p className="text-xs text-muted-foreground">{t('SECRETS_MASKED')}</p>
        {log.bodyTruncated && (
          <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {t('BODY_TRUNCATED')}
          </div>
        )}
        <JsonBlock label={t('BODY')} value={log.body} defaultOpen />
        <JsonBlock label={t('PARAMS')} value={log.params} />
        <JsonBlock label={t('QUERY')} value={log.query} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h4>
      <div className="space-y-2 rounded-md border p-3">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1 sm:grid-cols-[140px_1fr] sm:gap-3">
      <span className="text-muted-foreground">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function isEmptyJson(value: unknown) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'object')
    return Object.keys(value as object).length === 0;
  return false;
}

function JsonBlock({
  label,
  value,
  defaultOpen = false,
}: {
  label: string;
  value: unknown;
  defaultOpen?: boolean;
}) {
  const t = useTranslations('AUDIT_LOGS');
  const empty = isEmptyJson(value);
  const [open, setOpen] = useState(defaultOpen && !empty);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        disabled={empty}
        className="flex w-full items-center gap-1 text-left font-medium disabled:cursor-default disabled:text-muted-foreground"
      >
        <ChevronRight
          className={`h-4 w-4 transition-transform ${open ? 'rotate-90' : ''}`}
        />
        {label}
        {empty && <span className="font-normal">({t('EMPTY')})</span>}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <pre className="mt-2 max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs">
          {JSON.stringify(value, null, 2)}
        </pre>
      </CollapsibleContent>
    </Collapsible>
  );
}

function CopyValue({ value }: { value: string }) {
  const t = useTranslations('AUDIT_LOGS');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <div className="flex items-center gap-2">
      <code className="break-all text-xs">{value}</code>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-6 w-6 shrink-0"
        aria-label={t('COPY')}
        onClick={() => {
          navigator.clipboard.writeText(value);
          setCopied(true);
        }}
      >
        {copied ? (
          <CopyCheck className="h-3.5 w-3.5 text-green-600" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </Button>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
