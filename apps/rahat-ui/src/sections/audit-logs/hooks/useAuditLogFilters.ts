'use client';

import {
  AUDIT_ACTOR_TYPES,
  AUDIT_OUTCOMES,
  AuditActorType,
  AuditLogFilters,
  AuditOutcome,
} from '@rahat-ui/types';
import { startOfDay, subDays } from 'date-fns';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';

export const DEFAULT_PER_PAGE = 50;
const DEFAULT_RANGE_DAYS = 7;

const STRING_KEYS = [
  'actorId',
  'projectId',
  'module',
  'requestId',
  'q',
  'from',
  'to',
] as const;

export type AuditLogFilterPatch = Partial<AuditLogFilters>;

/**
 * Audit-log filters live in the URL search params so a filtered view can be
 * shared and survives refresh. When `from` is absent we default it to the
 * start of the day 7 days ago so queries stay time-bounded.
 */
export function useAuditLogFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Computed once per mount so the query key stays stable.
  const [defaultFrom] = useState(() =>
    startOfDay(subDays(new Date(), DEFAULT_RANGE_DAYS)).toISOString(),
  );

  const filters = useMemo<AuditLogFilters>(() => {
    const f: AuditLogFilters = {
      page: Number(searchParams.get('page')) || 1,
      perPage: Number(searchParams.get('perPage')) || DEFAULT_PER_PAGE,
    };
    STRING_KEYS.forEach((key) => {
      const v = searchParams.get(key);
      if (v) f[key] = v;
    });
    if (!f.from) f.from = defaultFrom;

    const outcome = searchParams.get('outcome') as AuditOutcome | null;
    if (outcome && AUDIT_OUTCOMES.includes(outcome)) f.outcome = outcome;

    const actorType = searchParams.get('actorType') as AuditActorType | null;
    if (actorType && AUDIT_ACTOR_TYPES.includes(actorType))
      f.actorType = actorType;

    if (searchParams.get('includeReads') === 'true') f.includeReads = true;
    return f;
  }, [searchParams, defaultFrom]);

  const replaceParams = useCallback(
    (params: URLSearchParams) => {
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  /** Merge a patch into the URL. Any change other than paging resets to page 1. */
  const setFilters = useCallback(
    (patch: AuditLogFilterPatch) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(patch).forEach(([key, value]) => {
        if (
          value === undefined ||
          value === null ||
          value === '' ||
          value === false
        ) {
          params.delete(key);
        } else {
          params.set(key, String(value));
        }
      });
      const isPaging = Object.keys(patch).every(
        (k) => k === 'page' || k === 'perPage',
      );
      if (!isPaging || 'perPage' in patch) params.delete('page');
      if (patch.page) params.set('page', String(patch.page));
      replaceParams(params);
    },
    [searchParams, replaceParams],
  );

  const reset = useCallback(
    () => replaceParams(new URLSearchParams()),
    [replaceParams],
  );

  const activeCount = useMemo(
    () =>
      [...STRING_KEYS, 'outcome', 'actorType', 'includeReads'].filter((k) =>
        searchParams.has(k),
      ).length,
    [searchParams],
  );

  return { filters, setFilters, reset, activeCount, defaultFrom };
}
