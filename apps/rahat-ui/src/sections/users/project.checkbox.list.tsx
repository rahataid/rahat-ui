import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useProjectList } from '@rahat-ui/query';
import { Checkbox } from '@rahat-ui/shadcn/src/components/ui/checkbox';
import { Input } from '@rahat-ui/shadcn/src/components/ui/input';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';

type ProjectCheckboxListProps = {
  /** Selected project uuids */
  value: string[];
  onChange: (value: string[]) => void;
  /** Projects already assigned: shown ticked, disabled and labelled */
  assigned?: string[];
  assignedLabel?: string;
};

/**
 * Searchable checkbox list of all projects, used to pick the projects a role
 * is assigned in. Shared by the "+ Assign Role" dialog and the Create User form.
 */
export default function ProjectCheckboxList({
  value,
  onChange,
  assigned = [],
  assignedLabel,
}: ProjectCheckboxListProps) {
  const tg = useTranslations('GLOBAL');
  const { data: projectList } = useProjectList();
  const [search, setSearch] = useState('');

  const projects = Array.isArray(projectList?.data) ? projectList.data : [];
  const query = search.trim().toLowerCase();
  // Filtering only hides projects; selected ones stay selected
  const filteredProjects = query
    ? projects.filter((project) =>
        (project.name ?? '').toLowerCase().includes(query),
      )
    : projects;

  return (
    <div className="space-y-2">
      <Input
        type="text"
        placeholder={tg('SEARCH_PROJECT')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        // Enter in the search box must not submit the surrounding form
        onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
      />
      <div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
        {filteredProjects.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {tg('PROJECTS_NOT_FOUND')}
          </p>
        ) : (
          filteredProjects.map((project) => {
            const projectId = project.uuid as string;
            const isAssigned = assigned.includes(projectId);
            const checked = isAssigned || value.includes(projectId);

            return (
              <div className="flex items-center gap-2" key={project.uuid}>
                <Checkbox
                  id={projectId}
                  checked={checked}
                  disabled={isAssigned}
                  onCheckedChange={(isChecked) =>
                    onChange(
                      isChecked === true
                        ? [...value, projectId]
                        : value.filter((id) => id !== projectId),
                    )
                  }
                />
                <Label htmlFor={projectId} className="mb-0 font-normal">
                  {project.name}
                  {isAssigned && assignedLabel && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      ({assignedLabel})
                    </span>
                  )}
                </Label>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
