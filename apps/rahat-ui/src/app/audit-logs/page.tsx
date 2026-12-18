'use client';

import { Suspense } from 'react';
import GlobalPermissionGuard from '../../components/global-can';
import { ACTIONS, SUBJECTS } from '../../constants/ability.constants';
import AuditLogsView from '../../sections/audit-logs/audit-logs.view';

// Gated on the same ability the API checks (`read` on `Audit Log`). The view
// also renders AccessDenied if the API still answers 403.
export default function AuditLogsPage() {
  return (
    <GlobalPermissionGuard action={ACTIONS.READ} subject={SUBJECTS.AUDIT_LOG}>
      <Suspense fallback={null}>
        <AuditLogsView />
      </Suspense>
    </GlobalPermissionGuard>
  );
}
