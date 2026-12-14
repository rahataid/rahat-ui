import { useProjectList } from '@rahat-ui/query';
import { Checkbox } from '@rahat-ui/shadcn/src/components/ui/checkbox';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';

type ProjectCheckboxListProps = {
  /** Selected project uuids */
  value: string[];
  onChange: (value: string[]) => void;
};

/**
 * Checkbox list of all projects, used to pick the projects a role is assigned in.
 * Shared by the "+ Assign Role" dialog and the Create User form.
 */
export default function ProjectCheckboxList({
  value,
  onChange,
}: ProjectCheckboxListProps) {
  const { data: projectList } = useProjectList();

  return (
    <div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
      {Array.isArray(projectList?.data) &&
        projectList.data.map((project) => {
          const projectId = project.uuid as string;
          const checked = value.includes(projectId);

          return (
            <div className="flex items-center gap-2" key={project.uuid}>
              <Checkbox
                id={projectId}
                checked={checked}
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
              </Label>
            </div>
          );
        })}
    </div>
  );
}
