import {
  ALL_PROJECTS,
  planAllOrSelected,
  toggleProject,
} from './project.roles';

describe('toggleProject', () => {
  const all = ['p1', 'p2', 'p3'];

  it('leaves every other project selected when one is unticked from all', () => {
    expect(toggleProject([ALL_PROJECTS], 'p2', false, all)).toEqual([
      'p1',
      'p3',
    ]);
  });

  it('adds and removes single projects', () => {
    expect(toggleProject(['p1'], 'p2', true, all)).toEqual(['p1', 'p2']);
    expect(toggleProject(['p1', 'p2'], 'p1', false, all)).toEqual(['p2']);
  });

  it('does not turn into all projects when every box is ticked', () => {
    expect(toggleProject(['p1', 'p2'], 'p3', true, all)).toEqual(all);
  });
});

describe('planAllOrSelected', () => {
  it('replaces single projects with all projects', () => {
    expect(planAllOrSelected([ALL_PROJECTS], ['p1', 'p2'])).toEqual({
      assign: [ALL_PROJECTS],
      remove: ['p1', 'p2'],
    });
  });

  it('replaces all projects with the selected ones', () => {
    expect(planAllOrSelected(['p1', 'p3'], [ALL_PROJECTS])).toEqual({
      assign: ['p1', 'p3'],
      remove: [ALL_PROJECTS],
    });
  });

  it('does not assign a project the user already has, so a retry works', () => {
    expect(planAllOrSelected(['p1', 'p3'], [ALL_PROJECTS, 'p1'])).toEqual({
      assign: ['p3'],
      remove: [ALL_PROJECTS],
    });
  });
});
