import { useTranslations } from 'next-intl';
import ConfirmationDialog from 'apps/rahat-ui/src/common/confirmationDialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@rahat-ui/shadcn/src/components/ui/form';
import HeaderWithBack from '../projects/components/header.with.back';
import { Input } from '@rahat-ui/shadcn/src/components/ui/input';
import { FormInput } from 'apps/rahat-ui/src/common';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@rahat-ui/shadcn/src/components/ui/checkbox';
import { SystemUserAuth } from '@rahat-ui/auth';
import { ScrollArea } from '@rahat-ui/shadcn/src/components/ui/scroll-area';
import {
  Accordion,
  AccordionItem,
  AccordionContent,
} from '@rahat-ui/shadcn/src/components/ui/accordion';
import { ChevronDown } from 'lucide-react';
import {
  SUBJECT_ACTIONS,
  PROJECT_SUBJECT_ACTIONS,
  lockedCoreActions,
  toggleCoreAction,
  lockedProjectActions,
  toggleProjectAction,
  syncCorePermissions,
  syncCoreRules,
  syncProjectPermissions,
} from '../../constants/user.const';
import PermissionsCard from './rolesandPermission/PermissionsCard';
import ProjectPermissionsCard from './rolesandPermission/ProjectPermissionsCard';
import React, { useEffect, useMemo, useRef } from 'react';
import Swal from 'sweetalert2';
import { useUserRoleCreate } from '@rumsan/react-query';
import { toRoleName } from '../../utils/role.name';

export default function UserAddRoleView() {
  const t = useTranslations('USERS_ADD_ROLE');
  const tg = useTranslations('GLOBAL');
  const [showClearDialog, setShowClearDialog] = React.useState(false);
  const router = useRouter();

  const [selectedSubjectActions, setSeletedSubjectActions] =
    React.useState<any>(null);
  const [selectedProjectSubjectActions, setSelectedProjectSubjectActions] =
    React.useState<any>(null);
  const [roleSearch, setRoleSearch] = React.useState('');
  const [projectRoleSearch, setProjectRoleSearch] = React.useState('');
  const [openSections, setOpenSections] = React.useState<string[]>([
    'roles',
    'project-roles',
  ]);
  const rolesSectionRef = React.useRef<HTMLDivElement>(null);
  const projectRolesSectionRef = React.useRef<HTMLDivElement>(null);

  const sectionRefs: Record<string, React.RefObject<HTMLDivElement>> = {
    roles: rolesSectionRef,
    'project-roles': projectRolesSectionRef,
  };

  const toggleSection = (section: string) => {
    setOpenSections((prev) => {
      const isOpening = !prev.includes(section);
      if (isOpening) {
        setTimeout(() => {
          sectionRefs[section]?.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 220);
      }
      return isOpening ? [...prev, section] : prev.filter((s) => s !== section);
    });
  };

  const createRole = useUserRoleCreate();

  const FormSchema = z.object({
    name: z.string().min(2, { message: t('NAME_MUST_BE_AT_LEAST4') }),
    isSystem: z.boolean(),
  });

  const form = useForm({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: '',
      isSystem: false,
    },
  });

  const filterNonEmptyArrays = (obj: any) => {
    return Object.keys(obj)
      .filter((key) => obj[key].length > 0)
      .reduce((acc: any, key) => {
        acc[key] = obj[key];
        return acc;
      }, {});
  };

  const handlePermissionUpdate = (subject: string, action: string) => {
    setSeletedSubjectActions((prevPermissions: any) => {
      const currentPerms =
        prevPermissions && prevPermissions[subject]
          ? prevPermissions[subject]
          : [];
      const updatedActions = toggleCoreAction(
        subject,
        currentPerms,
        action,
        lockedCore[subject],
      );

      // Core rules, e.g. User create -> User view + read
      return syncCoreRules(
        prevPermissions,
        { ...prevPermissions, [subject]: updatedActions },
        selectedProjectSubjectActions,
      );
    });
  };

  // Core actions required by the ticked project actions (e.g. Fund Management
  // disburse -> core beneficiary read): kept ticked and locked.
  const lockedCore = useMemo(
    () =>
      lockedCoreActions(selectedProjectSubjectActions, selectedSubjectActions),
    [selectedProjectSubjectActions, selectedSubjectActions],
  );
  // Keep core permissions in step with project ones: e.g. Fund Management
  // disburse adds core beneficiary read, removing both disburse actions
  // removes it again (unless View on beneficiary is ticked).
  const prevProjectPerms = useRef<any>(selectedProjectSubjectActions);
  useEffect(() => {
    const before = prevProjectPerms.current;
    const after = selectedProjectSubjectActions;
    prevProjectPerms.current = after;
    setSeletedSubjectActions((prev: any) =>
      syncCorePermissions(prev, before, after),
    );
  }, [selectedProjectSubjectActions]);

  const handleProjectPermissionUpdate = (subject: string, action: string) => {
    setSelectedProjectSubjectActions((prevPermissions: any) => {
      const currentPerms =
        prevPermissions && prevPermissions[subject]
          ? prevPermissions[subject]
          : [];
      const updatedActions = toggleProjectAction(
        subject,
        currentPerms,
        action,
        lockedProjectActions(prevPermissions)[subject],
      );

      // Add newly required project actions, remove released ones
      return syncProjectPermissions(prevPermissions, {
        ...prevPermissions,
        [subject]: updatedActions,
      });
    });
  };

  // Project actions locked by other ticked project actions
  const lockedProject = useMemo(
    () => lockedProjectActions(selectedProjectSubjectActions),
    [selectedProjectSubjectActions],
  );

  const filteredSubjects = Object.keys(SUBJECT_ACTIONS).filter((subject) =>
    subject.toLowerCase().includes(roleSearch.toLowerCase().trim()),
  );

  const filteredProjectSubjects = Object.keys(PROJECT_SUBJECT_ACTIONS).filter(
    (subject) =>
      subject.toLowerCase().includes(projectRoleSearch.toLowerCase().trim()),
  );

  const handleAddRole = async (data: z.infer<typeof FormSchema>) => {
    const validateData = FormSchema.parse(data);
    const sanitizedPerms = filterNonEmptyArrays({
      ...selectedSubjectActions,
      ...selectedProjectSubjectActions,
    });
    const hasPerms = Object.keys(sanitizedPerms).length > 0;
    if (!hasPerms)
      return Swal.fire(
        t('ERROR'),
        t('PLEASE_SELECT_AT_LEAST_ONE_PERMISSION'),
        'error',
      );
    const k = {
      ...validateData,
      name: toRoleName(validateData.name),
      permissions: sanitizedPerms,
    };

    try {
      await createRole.mutateAsync(k);
      router.push('/users/roles');
      Swal.fire(t('ROLE_CREATED_SUCCESSFULLY'), '', 'success');
      form.reset();
      setSeletedSubjectActions(null);
      setSelectedProjectSubjectActions(null);
      setRoleSearch('');
      setProjectRoleSearch('');
    } catch (e: any) {
      const errorMsg = e?.response?.data?.message || t('SOMETHING_WENT_WRONG');
      Swal.fire(t('ERROR'), errorMsg, 'error');
    }
  };

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleAddRole)}>
          <div className="p-4">
            <HeaderWithBack
              title={tg('ADD_ROLE')}
              subtitle={t('CREATE_A_NEW_ROLE_DETAIL')}
              path="/users/roles"
            />
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="border p-4 rounded-md space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => {
                    return (
                      <FormItem>
                        <FormLabel required>{t('ROLE_NAME')}</FormLabel>
                        <FormControl>
                          <FormInput
                            placeholder={t('ENTER_ROLE_NAME')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
                <SystemUserAuth hasContent={false}>
                  <FormField
                    control={form.control}
                    name="isSystem"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('IS_SYSTEM')}</FormLabel>
                        <FormControl>
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                            <p className="text-sm text-muted-foreground">
                              {t('THIS_ROLE_IS_PART_OF_THE')}
                            </p>
                          </div>
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </SystemUserAuth>
              </div>
              <ScrollArea className="h-[calc(100vh-253px)] pr-3">
                <div className="flex flex-col space-y-4">
                  <div className="border p-4 rounded-md">
                    <Accordion
                      type="multiple"
                      value={openSections}
                      onValueChange={setOpenSections}
                    >
                      <AccordionItem value="roles" ref={rolesSectionRef}>
                        <div className="flex items-center justify-between mb-4 mr-2">
                          <div>
                            <h1 className="font-medium text-lg">
                              {t('SELECT_ROLES')}
                            </h1>
                            <p className="text-muted-foreground text-sm">
                              {t('SELECT_ROLES_BELOW_TO_ASSIGN_TO')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSection('roles')}
                            className="shrink-0 p-1"
                            aria-label={t('TOGGLE_SELECT_ROLES_SECTION')}
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-200 ${
                                openSections.includes('roles')
                                  ? 'rotate-180'
                                  : ''
                              }`}
                            />
                          </button>
                        </div>
                        <AccordionContent className="pb-0">
                          <Input
                            placeholder={t('SEARCH_ROLES')}
                            value={roleSearch}
                            onChange={(e) => setRoleSearch(e.target.value)}
                            className="mb-4"
                            onClick={(e) => e.stopPropagation()}
                          />
                          <ScrollArea className="h-64 pr-3">
                            {filteredSubjects.length === 0 ? (
                              <p className="text-muted-foreground text-sm py-2">
                                No roles found
                              </p>
                            ) : (
                              filteredSubjects.map((subject) => (
                                <PermissionsCard
                                  key={subject}
                                  subject={subject}
                                  existingActions={
                                    selectedSubjectActions &&
                                    selectedSubjectActions[subject]
                                      ? selectedSubjectActions[subject]
                                      : []
                                  }
                                  onUpdate={handlePermissionUpdate}
                                  lockedActions={lockedCore[subject] ?? []}
                                />
                              ))
                            )}
                          </ScrollArea>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  </div>

                  <div className="border p-4 rounded-md">
                    <Accordion
                      type="multiple"
                      value={openSections}
                      onValueChange={setOpenSections}
                    >
                      <AccordionItem
                        value="project-roles"
                        ref={projectRolesSectionRef}
                      >
                        <div className="flex items-center justify-between mb-4 mr-2">
                          <div>
                            <h1 className="font-medium text-lg">
                              {t('SELECT_PROJECT_ROLES')}
                            </h1>
                            <p className="text-muted-foreground text-sm">
                              {t('SELECT_PROJECT_ROLES_BELOW_TO_ASSIGN_TO')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSection('project-roles')}
                            className="shrink-0 p-1"
                            aria-label={t(
                              'TOGGLE_SELECT_PROJECT_ROLES_SECTION',
                            )}
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-200 ${
                                openSections.includes('project-roles')
                                  ? 'rotate-180'
                                  : ''
                              }`}
                            />
                          </button>
                        </div>
                        <AccordionContent className="pb-0">
                          <Input
                            placeholder={t('SEARCH_PROJECT_ROLES')}
                            value={projectRoleSearch}
                            onChange={(e) =>
                              setProjectRoleSearch(e.target.value)
                            }
                            className="mb-4"
                            onClick={(e) => e.stopPropagation()}
                          />
                          <ScrollArea className="h-64 pr-3">
                            {filteredProjectSubjects.length === 0 ? (
                              <p className="text-muted-foreground text-sm py-2">
                                No project roles found
                              </p>
                            ) : (
                              filteredProjectSubjects.map((subject) => (
                                <ProjectPermissionsCard
                                  key={subject}
                                  subject={subject}
                                  actions={
                                    (PROJECT_SUBJECT_ACTIONS as any)[subject]
                                  }
                                  existingActions={
                                    selectedProjectSubjectActions &&
                                    selectedProjectSubjectActions[subject]
                                      ? selectedProjectSubjectActions[subject]
                                      : []
                                  }
                                  onUpdate={handleProjectPermissionUpdate}
                                  lockedActions={lockedProject[subject] ?? []}
                                />
                              ))
                            )}
                          </ScrollArea>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  </div>
                </div>
              </ScrollArea>
            </div>
          </div>
          <div className="flex justify-end space-x-2 p-4 border-t">
            <Button
              className="px-14"
              type="button"
              variant="secondary"
              onClick={() => setShowClearDialog(true)}
            >
              {tg('CLEAR')}
            </Button>
            <Button type="submit" className="px-10">
              {tg('ADD')}
            </Button>
          </div>
        </form>
      </Form>
      <ConfirmationDialog
        isConfirmationDialogOpen={showClearDialog}
        onCancel={() => setShowClearDialog(false)}
        onConfirm={() => {
          form.reset({
            name: '',
            isSystem: false,
          });
          setSeletedSubjectActions(null);
          setSelectedProjectSubjectActions(null);
          setRoleSearch('');
          setProjectRoleSearch('');
          setShowClearDialog(false);
        }}
        dialogTitle={tg('CLEAR_FORM')}
        dialogMessage={tg('FORM_CLEAR_ALERT')}
        confirmLabel={tg('CLEAR_ALL')}
      />
    </>
  );
}
