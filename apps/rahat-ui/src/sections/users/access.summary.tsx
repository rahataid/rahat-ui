import { useTranslations } from 'next-intl';
import { ShieldCheck } from 'lucide-react';
import { useProjectList } from '@rahat-ui/query';
import { useLabelDigits } from '../../utils/i18n/number';
import { ProjectAccessMode } from './project.access.field';

type IProps = {
  mode: ProjectAccessMode;
  /** Selected project uuids (mode 'specific') */
  selected: string[];
};

/** Create User: preview of the projects the user will get the role in */
export default function AccessSummary({ mode, selected }: IProps) {
  const t = useTranslations('USERS_DETAIL');
  const toLocalDigits = useLabelDigits();
  const { data: projectList } = useProjectList();
  const projects = Array.isArray(projectList?.data) ? projectList.data : [];

  const shown =
    mode === 'all'
      ? projects
      : mode === 'specific'
      ? projects.filter((p) => selected.includes(p.uuid as string))
      : [];

  let message = t('SUMMARY_NO_ACCESS');
  let note = '';
  if (mode === 'all') {
    message = t('SUMMARY_ALL_PROJECTS');
    note = t('SUMMARY_ALL_PROJECTS_NOTE');
  } else if (mode === 'specific') {
    if (shown.length) {
      message = toLocalDigits(
        t('SUMMARY_SPECIFIC_PROJECTS', { count: shown.length }),
      );
      note = t('SUMMARY_SPECIFIC_NOTE');
    } else {
      message = t('SUMMARY_SELECT_PROJECTS');
    }
  }

  return (
    <div className="mt-4 space-y-3 rounded-md border p-4">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4" />
        <p className="text-sm font-medium">{t('ACCESS_SUMMARY')}</p>
      </div>
      <p className={shown.length ? 'text-sm' : 'text-sm text-muted-foreground'}>
        {message}
      </p>
      {shown.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {shown.map((p) => (
            <span
              key={p.uuid}
              className="rounded-md border px-2.5 py-1 text-xs"
            >
              {p.name}
            </span>
          ))}
        </div>
      )}
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
