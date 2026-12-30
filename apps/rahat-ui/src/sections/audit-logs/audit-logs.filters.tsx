'use client';

import { useDebounce, useProjectList, useUsersList } from '@rahat-ui/query';
import { Badge } from '@rahat-ui/shadcn/components/badge';
import { Button } from '@rahat-ui/shadcn/components/button';
import { Calendar } from '@rahat-ui/shadcn/components/calendar';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@rahat-ui/shadcn/components/command';
import { Input } from '@rahat-ui/shadcn/components/input';
import { Label } from '@rahat-ui/shadcn/components/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@rahat-ui/shadcn/components/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@rahat-ui/shadcn/components/select';
import { Switch } from '@rahat-ui/shadcn/components/switch';
import { cn } from '@rahat-ui/shadcn/src';
import {
  AUDIT_ACTOR_TYPES,
  AUDIT_OUTCOMES,
  AuditActorType,
  AuditLogFilters,
  AuditOutcome,
} from '@rahat-ui/types';
import { endOfDay, format, startOfDay } from 'date-fns';
import {
  CalendarIcon,
  Check,
  ChevronsUpDown,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { DateRange } from 'react-day-picker';
import { AuditLogFilterPatch } from './hooks/useAuditLogFilters';

const ALL = '__all__';

type Props = {
  filters: AuditLogFilters;
  setFilters: (patch: AuditLogFilterPatch) => void;
  reset: () => void;
  activeCount: number;
};

export default function AuditLogsFilters({
  filters,
  setFilters,
  reset,
  activeCount,
}: Props) {
  const t = useTranslations('AUDIT_LOGS');

  // Search: local state, debounced into the URL.
  const [search, setSearch] = useState(filters.q ?? '');
  const debouncedSearch = useDebounce(search, 400);
  useEffect(() => {
    if ((debouncedSearch || undefined) !== filters.q) {
      setFilters({ q: debouncedSearch || undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);
  // Keep the input in sync when the URL changes from outside (e.g. Reset).
  useEffect(() => {
    if ((filters.q ?? '') !== debouncedSearch) setSearch(filters.q ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.q]);

  const moreCount = [
    filters.module,
    filters.actorType,
    filters.requestId,
  ].filter(Boolean).length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-64">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('SEARCH_PLACEHOLDER')}
          className="pl-8"
        />
      </div>

      <UserFilter
        value={filters.actorId}
        onChange={(actorId) => setFilters({ actorId })}
      />

      <ProjectFilter
        value={filters.projectId}
        onChange={(projectId) => setFilters({ projectId })}
      />

      <Select
        value={filters.outcome ?? ALL}
        onValueChange={(v) =>
          setFilters({ outcome: v === ALL ? undefined : (v as AuditOutcome) })
        }
      >
        <SelectTrigger className="w-full sm:w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t('ALL_OUTCOMES')}</SelectItem>
          {AUDIT_OUTCOMES.map((o) => (
            <SelectItem key={o} value={o}>
              {t(`OUTCOME_${o}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <DateRangeFilter
        from={filters.from}
        to={filters.to}
        onChange={(from, to) => setFilters({ from, to })}
        onClear={() => setFilters({ from: undefined, to: undefined })}
      />

      <MoreFilters
        filters={filters}
        setFilters={setFilters}
        count={moreCount}
      />

      {/* <div className="flex items-center gap-2 px-1">
        <Switch
          id="audit-include-reads"
          checked={!!filters.includeReads}
          onCheckedChange={(checked) =>
            setFilters({ includeReads: checked || undefined })
          }
        />
        <Label htmlFor="audit-include-reads" className="text-sm font-normal">
          {t('SHOW_READS')}
        </Label>
      </div> */}

      <Button
        variant="ghost"
        size="sm"
        onClick={reset}
        disabled={activeCount === 0}
        className="gap-1"
      >
        <RotateCcw className="h-4 w-4" />
        {t('RESET')}
      </Button>
    </div>
  );
}

function UserFilter({
  value,
  onChange,
}: {
  value?: string;
  onChange: (uuid?: string) => void;
}) {
  const t = useTranslations('AUDIT_LOGS');
  const [open, setOpen] = useState(false);
  const { data } = useUsersList({ page: 1, perPage: 1000 });
  const users: { uuid: string; name?: string; email?: string }[] =
    data?.data ?? [];
  const selected = users.find((u) => u.uuid === value);
  const label = (u: { name?: string; email?: string; uuid: string }) =>
    u.name || u.email || u.uuid;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            'w-full sm:w-48 justify-between font-normal',
            !value && 'text-muted-foreground',
          )}
        >
          <span className="truncate">
            {selected ? label(selected) : value ? value : t('ALL_USERS')}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder={t('SEARCH_USER')} />
          <CommandList className="max-h-64">
            <CommandEmpty>{t('NO_USER_FOUND')}</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value={`__all__ ${t('ALL_USERS')}`}
                onSelect={() => {
                  onChange(undefined);
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    'mr-2 h-4 w-4',
                    value ? 'opacity-0' : 'opacity-100',
                  )}
                />
                {t('ALL_USERS')}
              </CommandItem>
              {users.map((u) => (
                <CommandItem
                  key={u.uuid}
                  value={`${label(u)} ${u.email ?? ''} ${u.uuid}`}
                  onSelect={() => {
                    onChange(u.uuid);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      value === u.uuid ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="truncate">{label(u)}</span>
                    {u.email && u.name && (
                      <span className="text-xs text-muted-foreground truncate">
                        {u.email}
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function ProjectFilter({
  value,
  onChange,
}: {
  value?: string;
  onChange: (uuid?: string) => void;
}) {
  const t = useTranslations('AUDIT_LOGS');
  const { data } = useProjectList({ page: 1, perPage: 1000 });
  const projects: { uuid: string; name: string }[] =
    (data?.data as any[]) ?? [];

  return (
    <Select
      value={value ?? ALL}
      onValueChange={(v) => onChange(v === ALL ? undefined : v)}
    >
      <SelectTrigger className="w-full sm:w-44">
        <SelectValue placeholder={t('ALL_PROJECTS')} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{t('ALL_PROJECTS')}</SelectItem>
        {projects.map((p) => (
          <SelectItem key={p.uuid} value={p.uuid}>
            {p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DateRangeFilter({
  from,
  to,
  onChange,
  onClear,
}: {
  from?: string;
  to?: string;
  onChange: (from: string, to?: string) => void;
  onClear: () => void;
}) {
  const t = useTranslations('AUDIT_LOGS');
  const [open, setOpen] = useState(false);
  const committed = useMemo<DateRange>(
    () => ({
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    }),
    [from, to],
  );
  const [draft, setDraft] = useState<DateRange | undefined>(committed);

  useEffect(() => {
    if (open) setDraft(committed);
  }, [open, committed]);

  const label = committed.from
    ? `${format(committed.from, 'MMM d, yyyy')} – ${
        committed.to
          ? format(committed.to, 'MMM d, yyyy')
          : format(new Date(), 'MMM d, yyyy')
      }`
    : t('DATE_RANGE');

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full sm:w-auto justify-start font-normal gap-2"
        >
          <CalendarIcon className="h-4 w-4" />
          <span className="truncate">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          selected={draft}
          defaultMonth={draft?.from}
          numberOfMonths={2}
          disabled={{ after: new Date() }}
          onSelect={(range) => {
            setDraft(range);
            if (range?.from && range?.to) {
              onChange(
                startOfDay(range.from).toISOString(),
                endOfDay(range.to).toISOString(),
              );
              setOpen(false);
            }
          }}
          initialFocus
        />
        <div className="flex justify-end border-t p-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onClear();
              setOpen(false);
            }}
          >
            {t('CLEAR_DATES')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function MoreFilters({
  filters,
  setFilters,
  count,
}: {
  filters: AuditLogFilters;
  setFilters: (patch: AuditLogFilterPatch) => void;
  count: number;
}) {
  const t = useTranslations('AUDIT_LOGS');
  const [open, setOpen] = useState(false);
  const [module, setModule] = useState(filters.module ?? '');
  const [requestId, setRequestId] = useState(filters.requestId ?? '');
  const [actorType, setActorType] = useState<string>(filters.actorType ?? ALL);

  useEffect(() => {
    if (!open) return;
    setModule(filters.module ?? '');
    setRequestId(filters.requestId ?? '');
    setActorType(filters.actorType ?? ALL);
  }, [open, filters.module, filters.requestId, filters.actorType]);

  const apply = () => {
    setFilters({
      module: module.trim() || undefined,
      requestId: requestId.trim() || undefined,
      actorType: actorType === ALL ? undefined : (actorType as AuditActorType),
    });
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="gap-2 font-normal">
          <SlidersHorizontal className="h-4 w-4" />
          {t('MORE_FILTERS')}
          {count > 0 && (
            <Badge variant="secondary" className="px-1.5">
              {count}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-3" align="start">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="audit-module">{t('MODULE')}</Label>
            <Input
              id="audit-module"
              value={module}
              onChange={(e) => setModule(e.target.value)}
              placeholder={t('MODULE_PLACEHOLDER')}
            />
          </div>
          <div className="space-y-1">
            <Label>{t('ACTOR_TYPE')}</Label>
            <Select value={actorType} onValueChange={setActorType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t('ALL_ACTOR_TYPES')}</SelectItem>
                {AUDIT_ACTOR_TYPES.map((a) => (
                  <SelectItem key={a} value={a}>
                    {t(`ACTOR_${a}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-request-id">{t('REQUEST_ID')}</Label>
            <Input
              id="audit-request-id"
              value={requestId}
              onChange={(e) => setRequestId(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm">
              {t('APPLY')}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
