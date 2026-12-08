import { useTranslations } from "next-intl";
import { useLabelDigits } from 'apps/rahat-ui/src/utils/i18n/number';

import React, { useState, useCallback, useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { Label } from '@rahat-ui/shadcn/src/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@rahat-ui/shadcn/src/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@rahat-ui/shadcn/src/components/ui/command';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { Check, ChevronsUpDown, Lock } from 'lucide-react';
import { cn } from '@rahat-ui/shadcn/src/utils';

export type AudienceGroupOption = {
  id: string;
  name: string;
  count: number;
};

type TargetAudienceSelectorProps = {
  beneficiaryGroups: AudienceGroupOption[];
  stakeholderGroups: AudienceGroupOption[];
  isLoading?: boolean;
  disabled?: boolean;
};

export function TargetAudienceSelector({
  beneficiaryGroups,
  stakeholderGroups,
  isLoading,
  disabled = false,
}: TargetAudienceSelectorProps) {
  const t = useTranslations("AA_PROJECT");
  const formatDigits = useLabelDigits();
  const { watch, setValue, trigger, formState: { errors } } = useFormContext<any>();
  const [openBen, setOpenBen] = useState(false);
  const [openStake, setOpenStake] = useState(false);

  const selectedBeneficiaries = watch('beneficiaries') || [];
  const selectedStakeholders = watch('stakeholders') || [];

  const toggleBeneficiary = useCallback((option: AudienceGroupOption) => {
    const exists = selectedBeneficiaries.find((p: any) => p.id === option.id);
    const newVal = exists
      ? selectedBeneficiaries.filter((p: any) => p.id !== option.id)
      : [...selectedBeneficiaries, option];
    setValue('beneficiaries', newVal, { shouldValidate: true, shouldDirty: true });
    trigger();
  }, [selectedBeneficiaries, setValue, trigger]);

  const toggleStakeholder = useCallback((option: AudienceGroupOption) => {
    const exists = selectedStakeholders.find((p: any) => p.id === option.id);
    const newVal = exists
      ? selectedStakeholders.filter((p: any) => p.id !== option.id)
      : [...selectedStakeholders, option];
    setValue('stakeholders', newVal, { shouldValidate: true, shouldDirty: true });
    trigger();
  }, [selectedStakeholders, setValue, trigger]);

  const totalReach = useMemo(() => {
    const benCount = selectedBeneficiaries.reduce((sum: number, g: any) => sum + (g.count || 0), 0);
    const stakeCount = selectedStakeholders.reduce((sum: number, g: any) => sum + (g.count || 0), 0);
    return benCount + stakeCount;
  }, [selectedBeneficiaries, selectedStakeholders]);

  const removeBeneficiary = useCallback((id: string) => {
    setValue('beneficiaries', selectedBeneficiaries.filter((p: any) => p.id !== id), { shouldValidate: true, shouldDirty: true });
    trigger();
  }, [selectedBeneficiaries, setValue, trigger]);

  const removeStakeholder = useCallback((id: string) => {
    setValue('stakeholders', selectedStakeholders.filter((p: any) => p.id !== id), { shouldValidate: true, shouldDirty: true });
    trigger();
  }, [selectedStakeholders, setValue, trigger]);

  return (
    <div className="space-y-4 border rounded-md p-4 bg-slate-50">
      <div className="flex flex-col space-y-1">
        <div className="flex items-center gap-2">
          <Label className={cn("text-base font-semibold", disabled && "text-muted-foreground")}>
            {t("TARGET_AUDIENCE")}
          </Label>
          {disabled && (
            <span className="text-[11px] font-normal text-muted-foreground bg-muted px-1.5 py-0.5 rounded flex items-center gap-1 border border-border/50">
              <Lock className="w-3 h-3" />
              {t("LOCKED") || "Locked"}
            </span>
          )}
        </div>
        {!disabled && errors.targetAudience && (
          <p className="text-sm font-medium text-destructive">{errors.targetAudience.message as string}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        <div className="space-y-2 flex flex-col">
          <Label className="text-muted-foreground block mb-2">{t("BENEFICIARY_GROUP")}</Label>
          <Popover open={disabled ? false : openBen} onOpenChange={disabled ? undefined : setOpenBen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={openBen}
                disabled={isLoading || disabled}
                className={cn(
                  "w-full justify-between font-normal text-left",
                  disabled && "opacity-70 cursor-not-allowed bg-muted/40 shadow-none",
                  !disabled && errors.targetAudience && "shadow-[inset_4px_0_0_0_hsl(var(--destructive))] bg-red-50 focus-visible:ring-2 focus-visible:ring-destructive",
                  !disabled && !errors.targetAudience && selectedBeneficiaries.length > 0 && "shadow-[inset_4px_0_0_0_hsl(var(--primary))] bg-blue-50"
                )}
              >
                {selectedBeneficiaries.length > 0
                  ? `${formatDigits(selectedBeneficiaries.length)} ${t("GROUPS_SELECTED")}`
                  : isLoading ? t("LOADING") : t("SEARCH_BENEFICIARY_GROUP")}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[min(400px,calc(100vw-2rem))] p-0" align="start">
              <Command>
                <CommandInput placeholder={t("SEARCH_BENEFICIARY_GROUP")} />
                <CommandList>
                  <CommandEmpty>{t("NO_GROUP_FOUND")}</CommandEmpty>
                  <CommandGroup>
                    {beneficiaryGroups.map((option) => (
                      <CommandItem key={option.id} value={option.name} onSelect={() => toggleBeneficiary(option)} className="flex items-center min-w-0">
                        <Check className={cn("mr-2 h-4 w-4 shrink-0", selectedBeneficiaries.find((p: any) => p.id === option.id) ? "opacity-100" : "opacity-0")} />
                        <span className="truncate flex-1 min-w-0" title={option.name}>{option.name}</span>
                        <span className={cn("ml-auto text-xs shrink-0 pl-2", option.count === 0 ? "text-amber-600 font-medium" : "text-muted-foreground")}>
                          ({formatDigits(option.count)}{option.count === 0 ? ` - ${t('EMPTY')}` : ''})
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2 flex flex-col">
          <Label className="text-muted-foreground block mb-2">{t("STAKEHOLDER_GROUP")}</Label>
          <Popover open={disabled ? false : openStake} onOpenChange={disabled ? undefined : setOpenStake}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={openStake}
                disabled={isLoading || disabled}
                className={cn(
                  "w-full justify-between font-normal text-left",
                  disabled && "opacity-70 cursor-not-allowed bg-muted/40 shadow-none",
                  !disabled && errors.targetAudience && "shadow-[inset_4px_0_0_0_hsl(var(--destructive))] bg-red-50 focus-visible:ring-2 focus-visible:ring-destructive",
                  !disabled && !errors.targetAudience && selectedStakeholders.length > 0 && "shadow-[inset_4px_0_0_0_hsl(var(--primary))] bg-blue-50"
                )}
              >
                {selectedStakeholders.length > 0
                  ? `${formatDigits(selectedStakeholders.length)} ${t("GROUPS_SELECTED")}`
                  : isLoading ? t("LOADING") : t("SEARCH_STAKEHOLDER_GROUP")}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[min(400px,calc(100vw-2rem))] p-0" align="start">
              <Command>
                <CommandInput placeholder={t("SEARCH_STAKEHOLDER_GROUP")} />
                <CommandList>
                  <CommandEmpty>{t("NO_GROUP_FOUND")}</CommandEmpty>
                  <CommandGroup>
                    {stakeholderGroups.map((option) => (
                      <CommandItem key={option.id} value={option.name} onSelect={() => toggleStakeholder(option)} className="flex items-center min-w-0">
                        <Check className={cn("mr-2 h-4 w-4 shrink-0", selectedStakeholders.find((p: any) => p.id === option.id) ? "opacity-100" : "opacity-0")} />
                        <span className="truncate flex-1 min-w-0" title={option.name}>{option.name}</span>
                        <span className={cn("ml-auto text-xs shrink-0 pl-2", option.count === 0 ? "text-amber-600 font-medium" : "text-muted-foreground")}>
                          ({formatDigits(option.count)}{option.count === 0 ? ` - ${t('EMPTY')}` : ''})
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="pt-4 border-t mt-4">
        <Label className="text-sm font-semibold block mb-3">{t("SELECTED_AUDIENCE")}</Label>

        {selectedBeneficiaries.length === 0 && selectedStakeholders.length === 0 ? (
          <span className="text-sm text-muted-foreground italic">{t("NO_AUDIENCE_SELECTED_YET")}</span>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="flex flex-col space-y-2">
              <Label className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">{t("BENEFICIARIES")}</Label>
              <div className="flex flex-wrap gap-2 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
                {selectedBeneficiaries.length === 0 ? (
                  <span className="text-sm text-muted-foreground italic">{t("NONE_SELECTED")}</span>
                ) : (
                  selectedBeneficiaries.map((group: any) => (
                    <Badge
                      key={group.id}
                      variant="secondary"
                      title={group.name}
                      className={cn(
                        "px-3 py-1 text-sm font-normal flex items-center max-w-[220px]",
                        group.count === 0 && "bg-amber-50 text-amber-900 border border-amber-300"
                      )}
                    >
                      <span className="truncate">{group.name}</span>
                      <span className={cn("ml-1 shrink-0 font-medium", group.count === 0 ? "text-amber-700" : "opacity-70")}>
                        ({formatDigits(group.count)})
                      </span>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => removeBeneficiary(group.id)}
                          className="ml-2 text-muted-foreground hover:text-foreground transition-colors shrink-0"
                        >
                          ×
                        </button>
                      )}
                    </Badge>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-col space-y-2">
              <Label className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">{t("STAKEHOLDERS")}</Label>
              <div className="flex flex-wrap gap-2 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
                {selectedStakeholders.length === 0 ? (
                  <span className="text-sm text-muted-foreground italic">{t("NONE_SELECTED")}</span>
                ) : (
                  selectedStakeholders.map((group: any) => (
                    <Badge
                      key={group.id}
                      variant="outline"
                      title={group.name}
                      className={cn(
                        "px-3 py-1 text-sm font-normal bg-white flex items-center max-w-[220px]",
                        group.count === 0 && "bg-amber-50 text-amber-900 border border-amber-300"
                      )}
                    >
                      <span className="truncate">{group.name}</span>
                      <span className={cn("ml-1 shrink-0 font-medium", group.count === 0 ? "text-amber-700" : "opacity-70")}>
                        ({formatDigits(group.count)})
                      </span>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => removeStakeholder(group.id)}
                          className="ml-2 text-muted-foreground hover:text-foreground transition-colors shrink-0"
                        >
                          ×
                        </button>
                      )}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {(selectedBeneficiaries.length > 0 || selectedStakeholders.length > 0) && (
          <div className="mt-5 pt-3 border-t text-sm font-semibold flex justify-between items-center bg-card p-3 rounded-md shadow-sm">
            <span className="text-muted-foreground">{t("TOTAL_AUDIENCE_REACH")}</span>
            <span className="text-lg text-primary">{formatDigits(totalReach)} {t("INDIVIDUALS")}</span>
          </div>
        )}
      </div>
    </div>
  );
}
