'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Flag, HeartPulse, QrCode, Tags } from 'lucide-react';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@rahat-ui/shadcn/src/components/ui/tabs';
import AACategoriesView from './categories/categories.view';
import AAProjectPhasesView from './aa.phases';
import ProjectHealthView from './project-health/project-health.view';
import BeneficiaryQrConfigView from './beneficiary-qr/beneficiary-qr.view';
import ProjectSettingsHeader from './project.settings.header';

const SECTIONS = [
  {
    value: 'categories',
    labelKey: 'CATEGORIES',
    Icon: Tags,
    View: AACategoriesView,
  },
  {
    value: 'phases',
    labelKey: 'PHASES',
    Icon: Flag,
    View: AAProjectPhasesView,
  },
  {
    value: 'beneficiaryQr',
    labelKey: 'BENEFICIARY_QR',
    Icon: QrCode,
    View: BeneficiaryQrConfigView,
  },
  {
    value: 'health',
    labelKey: 'HEALTH',
    Icon: HeartPulse,
    View: ProjectHealthView,
  },
];

export default function AAProjectSettingsView() {
  const t = useTranslations('AA_PROJECT');
  const tab = useSearchParams().get('tab');
  const section = SECTIONS.find(({ value }) => value === tab) ?? SECTIONS[0];

  return (
    <div className="space-y-4 p-4">
      <ProjectSettingsHeader />
      <Tabs
        defaultValue={section.value}
        orientation="vertical"
        className="flex flex-col gap-4 lg:flex-row lg:items-start"
      >
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-md border p-2 lg:w-48 lg:shrink-0 lg:flex-col lg:items-stretch">
          {SECTIONS.map(({ value, labelKey, Icon }) => (
            <TabsTrigger
              key={value}
              value={value}
              className="shrink-0 justify-start gap-2 px-3 py-2 hover:bg-muted data-[state=active]:bg-primary data-[state=active]:text-white"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {t(labelKey)}
            </TabsTrigger>
          ))}
        </TabsList>
        {SECTIONS.map(({ value, View }) => (
          <TabsContent
            key={value}
            value={value}
            className="mt-0 min-w-0 flex-1 rounded-md border bg-card p-4"
          >
            <View />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
