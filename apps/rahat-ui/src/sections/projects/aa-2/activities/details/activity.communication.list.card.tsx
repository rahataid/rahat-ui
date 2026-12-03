import { useTranslations } from 'next-intl';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@rahat-ui/shadcn/src/components/ui/tabs';
import {
  IconLabelBtn,
  NoResult,
  SpinnerLoader,
} from 'apps/rahat-ui/src/common';
import { CommunicationCard } from '../components/communicationCard';
import { useActiveTab } from 'apps/rahat-ui/src/utils/useActivetab';
import { useMemo } from 'react';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { useNumberFormat } from 'apps/rahat-ui/src/utils/i18n/number';
import { Can } from 'apps/rahat-ui/src/components/can';
import {
  ACTIONS,
  SUBJECTS,
} from 'apps/rahat-ui/src/constants/ability.constants';
import { PlusIcon } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';

type CommunicationData = {
  groupId: string;
  groupType: string;
  transportId: string;
  message: string | { fileName: string; mediaURL: string };
  communicationId: string;
  transportName: string;
  sessionStatus: string;
};

type CommunicationList = {
  activityCommunication: any[];
  triggersCallback?: any[];
  loading?: boolean;
};

export default function CommunicationList({
  activityCommunication,
  triggersCallback,
  loading,
}: CommunicationList) {
  const getLinkedTriggers = (communicationId: string) =>
    (triggersCallback || []).filter((cb: any) =>
      (cb?.config?.communicationIds || []).includes(communicationId),
    );
  // Router goes here
  const router = useRouter();
  const pathname = usePathname();

  const t = useTranslations('AA_PROJECT');
  const defaultTab = useMemo(() => {
    const active = activityCommunication?.some(
      (d) =>
        d.sessionStatus === 'NEW' ||
        d.sessionStatus === 'PENDING' ||
        d.sessionStatus === 'SCHEDULED',
    );
    return active ? 'communications' : 'history';
  }, [activityCommunication]);

  const pendingCommunications = useMemo(() => {
    return activityCommunication?.filter(
      (d) =>
        d?.sessionStatus === 'NEW' ||
        d?.sessionStatus === 'PENDING' ||
        d?.sessionStatus === 'SCHEDULED',
    );
  }, [activityCommunication]);

  const completedCommunications = useMemo(() => {
    return activityCommunication?.filter(
      (d) => d?.sessionStatus === 'COMPLETED',
    );
  }, [activityCommunication]);

  const { activeTab, setActiveTab } = useActiveTab(defaultTab);
  const formatNum = useNumberFormat();
  return (
    <div className="border px-4 pt-2 rounded-xl ">
      <div className="mb-4 flex items-center justify-between">
        <div className=" w-full flex flex-row self-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              {t('COMMUNICATION_LIST')}
            </h1>{' '}
            <p className="text-sm text-gray-500">
              {t('LIST_OF_COMMUNICATIONS_IN_THIS_ACTIVITY')}
            </p>
          </div>
          <div>
            {' '}
            <Can action={ACTIONS.UPDATE} subject={SUBJECTS.ACTIVITY}>
              <IconLabelBtn
                Icon={PlusIcon}
                handleClick={() => router.push(`${pathname}/edit#comm`)}
                name={t('ADD_COMMUNICATION')}
                className="rounded-sm w-full "
              />
            </Can>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-gray-100 rounded-sm">
          <TabsTrigger
            value="communications"
            className="data-[state=active]:bg-white flex items-center gap-2"
          >
            {t('COMMUNICATIONS')}
            <Badge
              className={`h-5 w-5 justify-center text-white px-2 py-0 ${
                activeTab === 'communications' ? 'bg-blue-500 ' : 'bg-gray-500'
              }`}
            >
              {formatNum(pendingCommunications?.length ?? 0)}
            </Badge>
          </TabsTrigger>

          <TabsTrigger
            value="history"
            className="data-[state=active]:bg-white flex items-center gap-2"
          >
            {t('HISTORY')}
            <Badge
              className={`h-5 w-5 justify-center text-white px-2 py-0 ${
                activeTab === 'history' ? 'bg-blue-500 ' : 'bg-gray-500'
              }`}
            >
              {formatNum(completedCommunications?.length ?? 0)}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="communications">
          {loading && <SpinnerLoader />}
          <div className="overflow-y-auto  scrollbar-hidden xl:h-[calc(100vh-320px)] h-[calc(100vh-200px)]   ">
            {pendingCommunications?.length === 0 && !loading ? (
              <NoResult message={t('NO_COMMUNICATION')} />
            ) : (
              pendingCommunications?.map((comm, index) => (
                <CommunicationCard
                  key={index}
                  activityCommunication={comm}
                  linkedTriggers={getLinkedTriggers(comm.communicationId)}
                />
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="history">
          {loading && <SpinnerLoader />}
          <div className="overflow-y-auto  scrollbar-hidden xl:h-[calc(100vh-320px)]  h-[calc(100vh-200px)]  ">
            {completedCommunications?.length === 0 && !loading ? (
              <NoResult message={t('NO_HISTORY_AVAILABLE')} />
            ) : (
              completedCommunications?.map((comm, index) => (
                <CommunicationCard
                  key={index}
                  activityCommunication={comm}
                  linkedTriggers={getLinkedTriggers(comm.communicationId)}
                />
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
