'use client';

import Image from 'next/image';
import { useParams } from 'next/navigation';
import { UUID } from 'crypto';
import { useTranslations } from 'next-intl';
import { useProject } from '@rahat-ui/query';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { Skeleton } from '@rahat-ui/shadcn/src/components/ui/skeleton';
import { StatusBadge } from '../../projectList';

/** Shows which project the settings on the page belong to. */
export default function ProjectSettingsHeader() {
  const t = useTranslations('AA_PROJECT');
  const { id } = useParams();
  const { data, isLoading } = useProject(id as UUID);
  const project = data?.data;
  const extras = project?.extras as { project_image?: string } | undefined;

  return (
    <header className="flex items-center gap-4 rounded-md border bg-card p-4">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-white">
        {isLoading ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <Image
            src={extras?.project_image || '/rahat-logo.png'}
            alt=""
            width={64}
            height={64}
            className="h-full w-full object-contain"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="text-xl font-bold">{t('PROJECT_SETTINGS')}</h1>
        {isLoading ? (
          <Skeleton className="my-1 h-5 w-64 max-w-full" />
        ) : (
          project && (
            <div className="flex items-center gap-2">
              <p
                className="truncate font-semibold text-primary"
                title={project.name}
              >
                {project.name}
              </p>
              <Badge
                variant="outline"
                className="shrink-0 border-primary bg-secondary uppercase text-primary"
              >
                {project.type}
              </Badge>
              <div className="shrink-0">
                <StatusBadge status={project.status} />
              </div>
            </div>
          )
        )}
        <p className="text-sm text-muted-foreground">
          {t('SETTINGS_APPLY_TO_THIS_PROJECT')}
        </p>
      </div>
    </header>
  );
}
