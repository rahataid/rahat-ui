'use client';

import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { UUID } from 'crypto';
import { useTranslations } from 'next-intl';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import {
  APPROVAL_FLOW_SETTINGS,
  ApprovalEntityType,
  ApprovalFlowIssue,
  ApprovalFlowSettings,
  MAX_APPROVAL_LAYERS,
  SettingDataType,
  approvalFlowIssues,
  normalizeApprovalFlow,
  parseEmailList,
  useApprovalFlowSettings,
  useRoleList,
} from '@rahat-ui/query';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { Checkbox } from '@rahat-ui/shadcn/src/components/ui/checkbox';
import { Input } from '@rahat-ui/shadcn/src/components/ui/input';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@rahat-ui/shadcn/src/components/ui/select';

type LayerDraft = { key: number; label: string; role: string; emails: string };

type Draft = {
  enabledFor: Record<ApprovalEntityType, boolean>;
  layers: LayerDraft[];
};

type IProps = {
  submitRef?: MutableRefObject<
    (() => { name: string; value: unknown } | null) | null
  >;
};

const ENTITY_TYPES: { type: ApprovalEntityType; labelKey: string }[] = [
  { type: 'DISBURSEMENT', labelKey: 'TYPE_DISBURSEMENT' },
  { type: 'PAYOUT', labelKey: 'TYPE_PAYOUT' },
];

let nextKey = 0;
const newLayer = (label = '', role = '', emails = ''): LayerDraft => ({
  key: nextKey++,
  label,
  role,
  emails,
});

const toDraft = (settings: ApprovalFlowSettings): Draft => ({
  enabledFor: {
    PAYOUT: settings.enabledFor.PAYOUT === true,
    DISBURSEMENT: settings.enabledFor.DISBURSEMENT === true,
  },
  layers: settings.layers.map((layer) =>
    newLayer(layer.label, layer.role, layer.notifyEmails.join(', ')),
  ),
});

const toSettings = (draft: Draft): ApprovalFlowSettings =>
  normalizeApprovalFlow({
    enabledFor: draft.enabledFor,
    layers: draft.layers.map((layer) => ({
      label: layer.label,
      role: layer.role,
      notifyEmails: parseEmailList(layer.emails),
    })),
  });

export default function ApprovalFlowEditor({ submitRef }: IProps) {
  const t = useTranslations('APPROVALS');
  const g = useTranslations('GLOBAL');
  const { id } = useParams();
  const projectUUID = id as UUID;

  const flow = useApprovalFlowSettings(projectUUID);
  const { data: roleList } = useRoleList();

  const [draft, setDraft] = useState<Draft>(() => toDraft(flow.settings));
  const initialRef = useRef('');

  useEffect(() => {
    initialRef.current = JSON.stringify(normalizeApprovalFlow(flow.settings));
    setDraft(toDraft(flow.settings));
  }, [flow.settings]);

  const current = toSettings(draft);
  const issues = approvalFlowIssues(current);

  const handleSubmit = () => {
    if (JSON.stringify(current) === initialRef.current) return null;
    if (issues.length) throw new Error(t('FIX_APPROVAL_FLOW'));
    return {
      name: APPROVAL_FLOW_SETTINGS,
      value: current,
      dataType: SettingDataType.OBJECT,
    };
  };

  useEffect(() => {
    if (submitRef) submitRef.current = handleSubmit;
  });

  const roleNames: string[] = (roleList?.data ?? []).map(
    (role: { name: string }) => role.name,
  );
  const roleOptions = (layerRole: string) =>
    layerRole && !roleNames.includes(layerRole)
      ? [layerRole, ...roleNames]
      : roleNames;

  const updateLayer = (key: number, patch: Partial<LayerDraft>) =>
    setDraft((prev) => ({
      ...prev,
      layers: prev.layers.map((layer) =>
        layer.key === key ? { ...layer, ...patch } : layer,
      ),
    }));

  const moveLayer = (index: number, by: -1 | 1) =>
    setDraft((prev) => {
      const layers = [...prev.layers];
      const [layer] = layers.splice(index, 1);
      layers.splice(index + by, 0, layer);
      return { ...prev, layers };
    });

  const removeLayer = (key: number) =>
    setDraft((prev) => ({
      ...prev,
      layers: prev.layers.filter((layer) => layer.key !== key),
    }));

  const addLayer = () =>
    setDraft((prev) => ({ ...prev, layers: [...prev.layers, newLayer()] }));

  const issueText = (issue: ApprovalFlowIssue) => {
    switch (issue.code) {
      case 'LABEL_REQUIRED':
        return t('ISSUE_LABEL_REQUIRED', { level: issue.level });
      case 'ROLE_REQUIRED':
        return t('ISSUE_ROLE_REQUIRED', { level: issue.level });
      case 'INVALID_EMAIL':
        return t('ISSUE_INVALID_EMAIL', {
          level: issue.level,
          email: issue.email,
        });
      case 'TOO_MANY_LAYERS':
        return t('ISSUE_TOO_MANY_LAYERS', { max: issue.max });
    }
  };

  if (flow.isLoading) {
    return (
      <div className="p-4 text-sm text-muted-foreground">{g('LOADING')}</div>
    );
  }

  const anyEnabled = draft.enabledFor.PAYOUT || draft.enabledFor.DISBURSEMENT;

  return (
    <div className="rounded border bg-white p-4 space-y-4">
      <div>
        <h2 className="text-sm font-semibold">{t('FLOW_TITLE')}</h2>
        <p className="text-xs text-muted-foreground">
          {t('FLOW_DESCRIPTION')}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <span className="text-sm">{t('REQUIRE_APPROVAL_FOR')}</span>
        {ENTITY_TYPES.map(({ type, labelKey }) => (
          <div key={type} className="flex items-center space-x-2">
            <Checkbox
              id={`approval-flow-${type}`}
              checked={draft.enabledFor[type]}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({
                  ...prev,
                  enabledFor: { ...prev.enabledFor, [type]: checked === true },
                }))
              }
            />
            <Label htmlFor={`approval-flow-${type}`}>{t(labelKey)}</Label>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{t('LAYERS_HEADING')}</span>
          <span className="text-xs text-muted-foreground">
            {t('MAX_LAYERS', { max: MAX_APPROVAL_LAYERS })}
          </span>
        </div>

        {draft.layers.length > 0 && (
          <div className="grid grid-cols-[2rem_1fr_1fr_1.5fr_auto] items-center gap-2 text-xs text-muted-foreground">
            <span>#</span>
            <span>{t('LAYER_NAME')}</span>
            <span>{t('LAYER_ROLE')}</span>
            {/* <span>{t('LAYER_NOTIFY_EMAILS')}</span> */}
            <span />
          </div>
        )}

        {draft.layers.map((layer, index) => (
          <div
            key={layer.key}
            className="grid grid-cols-[2rem_1fr_1fr_1.5fr_auto] items-center gap-2"
          >
            <span className="text-sm font-medium">{index + 1}</span>
            <Input
              value={layer.label}
              placeholder={t('LAYER_NAME_PLACEHOLDER')}
              onChange={(event) =>
                updateLayer(layer.key, { label: event.target.value })
              }
            />
            <Select
              value={layer.role}
              onValueChange={(role) => updateLayer(layer.key, { role })}
            >
              <SelectTrigger>
                <SelectValue placeholder={t('SELECT_ROLE')} />
              </SelectTrigger>
              <SelectContent>
                {roleOptions(layer.role).map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/* <Input
              value={layer.emails}
              placeholder={t('LAYER_NOTIFY_EMAILS_PLACEHOLDER')}
              onChange={(event) =>
                updateLayer(layer.key, { emails: event.target.value })
              }
            /> */}
            <div className="flex items-center">
              {/* <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('MOVE_LAYER_UP')}
                disabled={index === 0}
                onClick={() => moveLayer(index, -1)}
              >
                <ArrowUp size={16} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('MOVE_LAYER_DOWN')}
                disabled={index === draft.layers.length - 1}
                onClick={() => moveLayer(index, 1)}
              >
                <ArrowDown size={16} />
              </Button> */}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('REMOVE_LAYER')}
                onClick={() => removeLayer(layer.key)}
              >
                <Trash2 size={16} className="text-red-600" />
              </Button>
            </div>
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={draft.layers.length >= MAX_APPROVAL_LAYERS}
          onClick={addLayer}
        >
          <Plus size={16} className="mr-1" />
          {t('ADD_LAYER')}
        </Button>
      </div>

      {anyEnabled && draft.layers.length === 0 && (
        <p className="text-sm text-orange-600">{t('NO_LAYERS_WARNING')}</p>
      )}
      {issues.length > 0 && (
        <ul className="space-y-1 text-sm text-red-600">
          {issues.map((issue) => (
            <li key={JSON.stringify(issue)}>{issueText(issue)}</li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">{t('FLOW_HINT')}</p>
      <p className="text-xs text-muted-foreground">{t('FLOW_APPLIES_NOTE')}</p>
    </div>
  );
}
