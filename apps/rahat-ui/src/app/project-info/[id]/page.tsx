'use client';

import ProjectInfoView from '../../../sections/projects/projectInfo.view';
import GlobalPermissionGuard from '../../../components/global-can';
import { ACTIONS, SUBJECTS } from '../../../constants/ability.constants';
import { ProjectAbilityProvider } from '../../../providers/project-ability-provider';

export default function ProjectInfoPage() {
  return (
    <ProjectAbilityProvider>
      <GlobalPermissionGuard action={ACTIONS.READ} subject={SUBJECTS.SETTINGS}>
        <ProjectInfoView />
      </GlobalPermissionGuard>
    </ProjectAbilityProvider>
  );
}
