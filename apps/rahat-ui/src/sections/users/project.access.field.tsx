import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { FolderKanban, Search, ShieldCheck } from 'lucide-react';
import { useProjectList } from '@rahat-ui/query';
import { Checkbox } from '@rahat-ui/shadcn/src/components/ui/checkbox';
import { cn } from '@rahat-ui/shadcn/src';
import { useLabelDigits } from '../../utils/i18n/number';

export type ProjectAccessMode = 'none' | 'all' | 'specific';

type IProps = {
  mode: ProjectAccessMode;
  onModeChange: (mode: ProjectAccessMode) => void;
  /** Selected project uuids (used when mode is 'specific') */
  value: string[];
  onChange: (value: string[]) => void;
};

/** Create User: No access / All projects / Specific projects (with search) */
export default function ProjectAccessField({
  mode,
  onModeChange,
  value,
  onChange,
}: IProps) {
  const t = useTranslations('USERS_DETAIL');
  const tg = useTranslations('GLOBAL');
  const toLocalDigits = useLabelDigits();
  const { data: projectList } = useProjectList();
  const [search, setSearch] = useState('');

  const projects = Array.isArray(projectList?.data) ? projectList.data : [];
  const query = search.trim().toLowerCase();
  const filtered = query
    ? projects.filter((p) => (p.name ?? '').toLowerCase().includes(query))
    : projects;
  const allIds = projects.map((p) => p.uuid as string);
  const allSelected =
    allIds.length > 0 && allIds.every((id) => value.includes(id));

  const toggle = (id: string, checked: boolean) =>
    onChange(checked ? [...value, id] : value.filter((v) => v !== id));

  const options: { mode: ProjectAccessMode; label: string }[] = [
    { mode: 'none', label: t('NO_ACCESS') },
    { mode: 'all', label: t('ALL_PROJECTS') },
    { mode: 'specific', label: t('SPECIFIC_PROJECTS') },
  ];

  const infoCard = (icon: React.ReactNode, title: string, hint: string) => (
    <div className="flex items-center gap-3 rounded-md border p-5">
      <div className="rounded-md bg-muted p-2.5 text-muted-foreground">
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Segmented control */}
      <div
        role="radiogroup"
        className="grid grid-cols-3 gap-1 rounded border bg-secondary p-1"
      >
        {options.map((o) => (
          <button
            key={o.mode}
            type="button"
            role="radio"
            aria-checked={mode === o.mode}
            onClick={() => onModeChange(o.mode)}
            className={cn(
              'rounded-sm px-3 py-1.5 text-sm transition-colors',
              mode === o.mode
                ? 'bg-primary font-medium text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>

      {mode === 'none' &&
        infoCard(
          <ShieldCheck className="h-5 w-5" />,
          t('NO_PROJECT_ACCESS'),
          t('NO_PROJECT_ACCESS_HINT'),
        )}

      {mode === 'all' &&
        infoCard(
          <FolderKanban className="h-5 w-5" />,
          t('ACCESS_TO_EVERY_PROJECT'),
          t('ACCESS_TO_EVERY_PROJECT_HINT'),
        )}

      {mode === 'specific' && (
        <div className="rounded-md border">
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              // Enter in the search box must not submit the form
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              placeholder={tg('SEARCH_PROJECT')}
              className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2 text-xs">
            <span className="text-muted-foreground">
              {toLocalDigits(
                t('SELECTED_OF_TOTAL', {
                  count: value.length,
                  total: projects.length,
                }),
              )}
            </span>
            <button
              type="button"
              className="font-medium hover:underline disabled:opacity-50"
              disabled={!projects.length}
              onClick={() => onChange(allSelected ? [] : allIds)}
            >
              {allSelected ? tg('CLEAR') : tg('SELECT_ALL')}
            </button>
          </div>
          <div className="max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="p-3 text-sm text-muted-foreground">
                {tg('PROJECTS_NOT_FOUND')}
              </p>
            ) : (
              filtered.map((project) => {
                const id = project.uuid as string;
                return (
                  <label
                    key={id}
                    htmlFor={`project-${id}`}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/40"
                  >
                    <Checkbox
                      id={`project-${id}`}
                      checked={value.includes(id)}
                      onCheckedChange={(c) => toggle(id, c === true)}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {project.name}
                      </p>
                      {project.type && (
                        <p className="text-xs uppercase text-muted-foreground">
                          {project.type}
                        </p>
                      )}
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
