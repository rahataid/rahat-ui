/** `xrefId` of a role held on every project, including ones created later. */
export const ALL_PROJECTS = '*';

/** Ticks or unticks one project. Unticking from "all" keeps every other one. */
export const toggleProject = (
  selected: string[],
  projectId: string,
  checked: boolean,
  allProjectIds: string[],
): string[] => {
  const current = selected.includes(ALL_PROJECTS) ? allProjectIds : selected;
  return checked
    ? [...current, projectId]
    : current.filter((id) => id !== projectId);
};

/**
 * Role rows to add and remove when a role moves to, or away from, all projects.
 * Add before removing, so a failure never leaves the user with less access.
 */
export const planAllOrSelected = (selected: string[], existing: string[]) => ({
  assign: selected.filter((id) => !existing.includes(id)),
  remove: existing.filter((id) => !selected.includes(id)),
});
