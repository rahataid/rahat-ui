'use client';
import Image from 'next/image';
import { Card, CardContent } from '@rahat-ui/shadcn/components/card';
import { useRouter } from 'next/navigation';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@rahat-ui/shadcn/src/components/ui/dropdown-menu';
import { useTranslations } from 'next-intl';
import { MoreVertical, Settings } from 'lucide-react';
import { UUID } from 'crypto';
import { TruncatedCell } from './aa-2/stakeholders/component/TruncatedCell';
import { TooltipText } from '../../components/tootltip.text';
import { GlobalCan } from '../../components/global-can';
import { ACTIONS, SUBJECTS } from '../../constants/ability.constants';
import { StatusBadge } from './projectList';
import { toast } from 'react-toastify';

type CardProps = {
  address: UUID;
  title: string;
  subTitle: string;
  image: string;
  badge: string;
  status: string;
  isPinned?: boolean;
  onTogglePin?: () => void;
  hidePin?: boolean;
  extras?: Record<string, any> | null;
};

export default function CommonCard({
  address,
  title,
  subTitle,
  image,
  badge,
  status,
  isPinned = false,
  onTogglePin,
  hidePin = false,
  extras,
}: CardProps) {
  const t = useTranslations('PROJECTS_LIST');
  const g = useTranslations('GLOBAL');
  const router = useRouter();

  const isNotReady = status === 'NOT_READY';

  const handleClick = () => {
    if (isNotReady) {
      toast.warn(t('PROJECT_NOT_READY'));
      return;
    }
    const type = extras?.REDIRECT_TO ?? badge;
    router.push(`/projects/${type.toLowerCase()}/${address}`);
  };

  return (
    <Card
      onClick={handleClick}
      className="rounded-md border shadow  cursor-pointer"
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3 gap-2">
          <TooltipText
            title={title}
            content={title}
            titleClassName="font-bold text-l text-primary w-full min-w-0 flex-1"
          />
          {!hidePin && (
            <Button
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin?.();
              }}
              className="mt-1 p-0 bg-transparent w-6 h-6"
            >
              {isPinned ? (
                <Image
                  src="/svg/pin-on.svg"
                  alt={t('UNPIN_PROJECT')}
                  title={t('UNPIN_PROJECT')}
                  className="w-5 h-5 cursor-pointer active:scale-95 transition-transform"
                  width={25}
                  height={25}
                />
              ) : (
                <Image
                  src="/svg/pin-off.svg"
                  alt={t('PIN_PROJECT')}
                  title={t('PIN_PROJECT')}
                  className="w-5 h-5 cursor-pointer active:scale-95 transition-transform"
                  width={25}
                  height={25}
                />
              )}
            </Button>
          )}
        </div>
        <div className="rounded-md border bg-white flex justify-center items-center mb-3 overflow-hidden h-[180px]">
          <Image
            className="object-contain w-full h-full"
            src={image}
            alt="project"
            height={200}
            width={400}
          />
        </div>
        <div className="flex items-center gap-2 mb-2">
          <Badge
            variant="outline"
            className="border-primary text-primary cursor-auto bg-secondary"
          >
            {badge}
          </Badge>
          <StatusBadge status={status} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <TruncatedCell
              text={subTitle}
              maxLength={40}
              className="text-sm text-gray-500 w-full"
            />
          </div>
          <GlobalCan action={ACTIONS.UPDATE} subject={SUBJECTS.SETTINGS}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  aria-label={g('OPEN_MENU')}
                  onClick={(e) => e.stopPropagation()}
                  className="p-0 bg-transparent w-6 h-6 shrink-0"
                >
                  <MoreVertical size={20} strokeWidth={1.5} />
                </Button>
              </DropdownMenuTrigger>
              {/* Clicks in the menu also reach the card, which would open the project. */}
              <DropdownMenuContent
                align="end"
                onClick={(e) => e.stopPropagation()}
              >
                <DropdownMenuItem
                  onClick={() => router.push(`/project-info/${address}`)}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  {t('PROJECT_SETTINGS')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </GlobalCan>
        </div>
      </CardContent>
    </Card>
  );
}
