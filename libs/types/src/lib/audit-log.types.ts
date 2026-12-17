export type AuditKind = 'READ' | 'WRITE';
export type AuditOutcome = 'SUCCESS' | 'FAILED' | 'DENIED';
export type AuditActorType = 'USER' | 'SERVICE' | 'APP' | 'ANONYMOUS';

export const AUDIT_OUTCOMES: AuditOutcome[] = ['SUCCESS', 'FAILED', 'DENIED'];
export const AUDIT_ACTOR_TYPES: AuditActorType[] = [
  'USER',
  'SERVICE',
  'APP',
  'ANONYMOUS',
];

export interface AuditLogListItem {
  uuid: string;
  occurredAt: string;
  requestId: string | null;
  actorType: AuditActorType;
  actorId: string | null;
  actorName: string | null;
  actorRoles: string[];
  impersonatedBy: string | null;
  kind: AuditKind;
  action: string;
  actionLabel: string | null;
  module: string | null;
  summary: string | null;
  entityType: string | null;
  entityId: string | null;
  resultRef: string | null;
  projectId: string | null;
  projectName: string | null;
  projectType: string | null;
  method: string | null;
  path: string | null;
  outcome: AuditOutcome;
  statusCode: number | null;
  errorMessage: string | null;
  durationMs: number | null;
}

export interface AuditLogFile {
  originalname?: string;
  mimetype?: string;
  size?: number;
}

export interface AuditLogDetail extends AuditLogListItem {
  url: string | null;
  sessionId: string | null;
  actionKey: string | null;
  params: unknown;
  query: unknown;
  body: unknown;
  bodyTruncated: boolean;
  file: AuditLogFile | null;
  errorCode: string | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface AuditLogFilters {
  page?: number;
  perPage?: number;
  includeReads?: boolean;
  kind?: AuditKind;
  outcome?: AuditOutcome;
  actorType?: AuditActorType;
  actorId?: string;
  projectId?: string;
  module?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  requestId?: string;
  q?: string;
  from?: string;
  to?: string;
}

export interface AuditLogListMeta {
  total: number;
  lastPage: number;
  currentPage: number;
  perPage: number;
  prev: number | null;
  next: number | null;
}

export interface AuditLogListResponse {
  success: boolean;
  data: AuditLogListItem[];
  meta: AuditLogListMeta;
}
