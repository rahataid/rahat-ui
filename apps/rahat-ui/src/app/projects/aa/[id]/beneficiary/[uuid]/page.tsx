'use client';

import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';
import ProjectPermissionGuard from 'apps/rahat-ui/src/guards/project-permission-guard';
import dynamic from 'next/dynamic';

const BeneficaryDetailPage = dynamic(
  () =>
    import('apps/rahat-ui/src/sections/projects/aa-2/beneficiary').then(
      (mod) => mod.AABeneficiaryDetails,
    ),
  {
    ssr: false,
  },
);

export default function Page() {
  return (
    <ProjectPermissionGuard
      action={ACTIONS.READ}
      subject={SUBJECTS.PROJECT_BENEFICIARY}
    >
      <BeneficaryDetailPage />
    </ProjectPermissionGuard>
  );
}
