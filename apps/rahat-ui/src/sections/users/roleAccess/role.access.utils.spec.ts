import { ActiveUserRole } from '../use.user.active.roles';
import { getProjectAssignments } from './role.access.utils';

const row = (id: number, roleId: number, xrefId: string | null) =>
  ({ id, roleId, xrefId } as ActiveUserRole);

const summary = (entries: [string, ActiveUserRole[]][]) =>
  entries.map(([project, roles]) => [project, roles.map((r) => r.id)]);

describe('getProjectAssignments', () => {
  it('lists a * role under every project', () => {
    const result = getProjectAssignments(
      [row(1, 10, '*'), row(2, 20, 'p2'), row(3, 30, null)],
      ['p1', 'p2', 'p3'],
    );

    expect(summary(result)).toEqual([
      ['p1', [1]],
      ['p2', [1, 2]],
      ['p3', [1]],
    ]);
  });

  it('shows a role once when it is also held on the project itself', () => {
    const result = getProjectAssignments(
      [row(1, 10, 'p1'), row(2, 10, '*')],
      ['p1'],
    );

    expect(summary(result)).toEqual([['p1', [2]]]);
  });

  it('keeps single projects when there is no * role', () => {
    const result = getProjectAssignments([row(1, 10, 'p2')], ['p1', 'p2']);

    expect(summary(result)).toEqual([['p2', [1]]]);
  });
});
