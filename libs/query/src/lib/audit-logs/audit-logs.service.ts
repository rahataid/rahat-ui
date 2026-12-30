import {
  AuditLogDetail,
  AuditLogFilters,
  AuditLogListResponse,
} from '@rahat-ui/types';
import { useRSQuery } from '@rumsan/react-query';
import {
  keepPreviousData,
  useQuery,
  UseQueryResult,
} from '@tanstack/react-query';

export const AUDIT_LOG_QUERY_KEYS = {
  LIST: 'AUDIT_LOGS',
  DETAIL: 'AUDIT_LOG',
};

// Drop empty values so the backend's optional filters stay unset.
const stripEmpty = (filters: AuditLogFilters) =>
  Object.fromEntries(
    Object.entries(filters).filter(
      ([, v]) => v !== undefined && v !== null && v !== '' && v !== false,
    ),
  );

// A 403 means the user lacks `read` on `Audit Log`; retrying won't help.
const retryUnlessForbidden = (failureCount: number, error: any) =>
  error?.response?.status !== 403 && failureCount < 2;

export const isForbiddenError = (error: unknown) =>
  (error as any)?.response?.status === 403;

export const useAuditLogs = (
  filters: AuditLogFilters,
): UseQueryResult<AuditLogListResponse, Error> => {
  const { queryClient, rumsanService } = useRSQuery();
  return useQuery(
    {
      queryKey: [AUDIT_LOG_QUERY_KEYS.LIST, filters],
      queryFn: async () => {
        const res = await rumsanService.client.get('/audit-logs', {
          params: stripEmpty(filters),
        });
        return res.data;
      },
      placeholderData: keepPreviousData,
      retry: retryUnlessForbidden,
    },
    queryClient,
  );
};

export const useAuditLog = (
  uuid?: string | null,
): UseQueryResult<AuditLogDetail, Error> => {
  const { queryClient, rumsanService } = useRSQuery();
  return useQuery(
    {
      queryKey: [AUDIT_LOG_QUERY_KEYS.DETAIL, uuid],
      queryFn: async () => {
        const res = await rumsanService.client.get(`/audit-logs/${uuid}`);
        return res.data?.data;
      },
      enabled: !!uuid,
      retry: retryUnlessForbidden,
    },
    queryClient,
  );
};
