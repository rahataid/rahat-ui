import { useTranslations } from 'next-intl';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import React, { useState } from 'react';
import { z } from 'zod';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@rahat-ui/shadcn/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectValue,
} from '@rahat-ui/shadcn/src/components/ui/select';
import { FormSelectTrigger } from 'apps/rahat-ui/src/common';

import { useRoleList, useUserRolesRemove } from '@rumsan/react-query';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import CoreBtnComponent from '../../components/core.btn';
import { Plus } from 'lucide-react';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@rahat-ui/shadcn/src/components/ui/form';
import { UUID } from 'crypto';
import { useSettingsStore } from '@rahat-ui/query';
import { resolveBackendErrorMessage } from '@rahat-ui/query/utils/i18n/backend-error';
import {
  useAddAdmin,
  useAddManager,
} from '../../hooks/el/contracts/el-contracts';
import { Role, User } from '@rumsan/sdk/types';
import {
  useAssigToMultipleProjects,
  useUserAssignRole,
} from './use.user.add.project.role';
import { ActiveUserRole, useUserActiveRoles } from './use.user.active.roles';
import { toast } from 'react-toastify';
import ProjectCheckboxList from './project.checkbox.list';
import { ALL_PROJECTS, planAllOrSelected } from './project.roles';
import { formatRoleName } from '../../utils/role.name';

type IProps = {
  userDetails: User;
  /** Custom trigger; defaults to the "+ Assign Role" button */
  trigger?: React.ReactNode;
};
export default function AssignRoleDialog({ userDetails, trigger }: IProps) {
  const t = useTranslations('USERS_DETAIL');
  const tg = useTranslations('GLOBAL');
  const tb = useTranslations();
  const [open, setOpen] = useState(false);
  const contractSettings = useSettingsStore((state) => state.accessManager);
  const roleSync = useSettingsStore((state) => state.roleOnChainSync);

  const { data: roleList } = useRoleList({ page: 1, perPage: 100 });
  const { data: activeRoles } = useUserActiveRoles(userDetails?.uuid as UUID);

  const addManager = useAddManager();
  const addAdmin = useAddAdmin();
  const assignRole = useUserAssignRole();
  const newAssignRole = useAssigToMultipleProjects();
  const removeRole = useUserRolesRemove();

  const FormSchema = z.object({
    roles: z.array(z.string()).length(1, { message: t('PLEASE_SELECT_ROLE') }),
    projects: z.array(z.string()),
  });

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      roles: [],
      projects: [],
    },
  });

  // Projects where this role is already assigned to the user
  const assignedProjectsOf = (roleName?: string): string[] =>
    (activeRoles?.data || [])
      .filter(
        (activeRole: ActiveUserRole) =>
          activeRole.Role?.name === roleName && activeRole.xrefId,
      )
      .map((activeRole: ActiveUserRole) => activeRole.xrefId as string);
  const selectedRole = form.watch('roles')[0];
  const assignedProjects = assignedProjectsOf(selectedRole);
  const heldOnAll = assignedProjects.includes(ALL_PROJECTS);
  const leavingAll =
    heldOnAll && !form.watch('projects').includes(ALL_PROJECTS);

  const isRoleAlreadyAssigned = (roleName: string, xrefId: string | null) => {
    return (activeRoles?.data || []).some(
      (activeRole: ActiveUserRole) =>
        activeRole.Role?.name === roleName &&
        (activeRole.xrefId || null) === (xrefId || null),
    );
  };

  // Moving a role to, or away from, all projects. Adds before it removes.
  const changeAllProjects = async (roleName: string, selected: string[]) => {
    const uuid = userDetails?.uuid as UUID;
    const { assign, remove } = planAllOrSelected(
      selected,
      assignedProjectsOf(roleName),
    );
    if (assign.length > 0) {
      await newAssignRole.mutateAsync({
        uuid,
        data: {
          roles: assign.map((xrefId) => ({ name: roleName, xrefId })),
        },
      });
    }
    for (const xrefId of remove) {
      await removeRole.mutateAsync({
        uuid,
        roles: [roleName],
        xrefId: xrefId as UUID,
      });
    }
    form.reset();
    setOpen(false);
  };

  const onSubmit = async (data: z.infer<typeof FormSchema>) => {
    const roleName = data.roles[0];
    const selectedProjects: string[] = data.projects;

    const toAll = selectedProjects.includes(ALL_PROJECTS);
    const fromAll = isRoleAlreadyAssigned(roleName, ALL_PROJECTS);
    if (toAll && fromAll) {
      return toast.error(t('ROLE_ALREADY_ASSIGNED'));
    }
    // Without this, an empty list would assign the role platform-wide
    if (fromAll && selectedProjects.length === 0) {
      return toast.error(t('SELECT_PROJECT_OR_DELETE_ROLE'));
    }

    if (
      selectedProjects.length === 0 &&
      isRoleAlreadyAssigned(roleName, null)
    ) {
      return toast.error(t('ROLE_ALREADY_ASSIGNED'));
    }

    try {
      if (toAll || fromAll) {
        await changeAllProjects(roleName, selectedProjects);
      } else if (selectedProjects.length > 0) {
        const alreadyAssignedProject = selectedProjects.some((projectId) =>
          isRoleAlreadyAssigned(roleName, projectId),
        );
        if (alreadyAssignedProject) {
          return toast.error(t('ROLE_ALREADY_ASSIGNED'));
        }

        await newAssignRole.mutateAsync({
          uuid: userDetails?.uuid as UUID,
          data: {
            roles: selectedProjects.map((xrefId) => ({
              name: roleName,
              xrefId,
            })),
          },
        });
        form.reset();
        setOpen(false);
      } else if (roleSync === true) {
        if (data.roles.includes('Manager')) {
          await addManager.mutateAsync({
            data: userDetails,
            walletAddress: userDetails?.wallet as `0x${string}`,
            contractAddress: contractSettings as `0x${string}`,
          });
          form.reset();
          setOpen(false);
        } else if (data.roles.includes('Admin')) {
          await addAdmin.mutateAsync({
            data: userDetails,
            walletAddress: userDetails?.wallet as `0x${string}`,
            contractAddress: contractSettings as `0x${string}`,
          });
          form.reset();
          setOpen(false);
        } else {
          await assignRole.mutateAsync({
            uuid: userDetails?.uuid as UUID,
            name: data.roles[0],
          });
          form.reset();
          setOpen(false);
        }
      } else {
        await assignRole.mutateAsync({
          uuid: userDetails?.uuid as UUID,
          name: data.roles[0],
        });
        form.reset();
        setOpen(false);
      }
    } catch (error: unknown) {
      // error.message on an Axios error is a generic HTTP status string,
      // not the backend's actual message -- read it from the response body.
      const e = error as {
        response?: {
          data?: {
            code?: string;
            name?: string;
            params?: Record<string, string | number | Date>;
            message?: string;
          };
        };
        message?: string;
      };
      const rawMessage: string =
        e?.response?.data?.message ||
        e?.message ||
        tg('AN_UNEXPECTED_ERROR_OCCURRED');
      const errorMessage = resolveBackendErrorMessage(
        tb,
        e?.response?.data?.code || e?.response?.data?.name,
        e?.response?.data?.params,
        ['USERS'],
        rawMessage,
      );
      return toast.error(errorMessage || t('ERROR_ASSIGNING_ROLE'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger>
          <CoreBtnComponent
            className="text-primary hover:text-primary"
            variant="ghost"
            name={t('ASSIGN_ROLE')}
            Icon={Plus}
            handleClick={() => undefined}
          />
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader className="mb-2">
          <DialogTitle>{t('ASSIGN_ROLE')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <DialogDescription>
              <div className="flex flex-col space-y-4">
                <FormField
                  control={form.control}
                  name="roles"
                  render={({ field }) => {
                    return (
                      <FormItem>
                        <FormLabel required>{tg('ROLE')}</FormLabel>
                        <Select
                          onValueChange={(value) => {
                            field.onChange([value]);
                            const already = assignedProjectsOf(value);
                            const picked = assignedProjectsOf(
                              field.value[0],
                            ).includes(ALL_PROJECTS)
                              ? []
                              : form.getValues('projects');
                            form.setValue(
                              'projects',
                              already.includes(ALL_PROJECTS)
                                ? [ALL_PROJECTS]
                                : picked.filter((id) => !already.includes(id)),
                            );
                          }}
                          value={field.value[0]}
                        >
                          <FormControl>
                            <FormSelectTrigger value={field.value[0]}>
                              <SelectValue
                                placeholder={t('PLEASE_SELECT_ROLE')}
                              />
                            </FormSelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectGroup>
                              {Array.isArray(roleList?.data) &&
                                roleList.data.map((role: Role) => (
                                  <SelectItem value={role.name} key={role.id}>
                                    {formatRoleName(role.name)}
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
                <FormField
                  control={form.control}
                  name="projects"
                  render={({ field }) => {
                    return (
                      <FormItem>
                        <FormLabel>{t('PROJECT_OPTIONAL')}</FormLabel>
                        <ProjectCheckboxList
                          value={field.value}
                          onChange={field.onChange}
                          assigned={heldOnAll ? [] : assignedProjects}
                          assignedLabel={t('ALREADY_ASSIGNED')}
                        />
                        {leavingAll && (
                          <p className="text-xs text-amber-600">
                            {t('NEW_PROJECTS_NOT_ADDED')}
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </div>
            </DialogDescription>
            <DialogFooter>
              <div className="flex items-center justify-center mt-10 gap-4">
                <DialogClose asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => form.reset()}
                  >
                    {tg('CANCEL')}
                  </Button>
                </DialogClose>
                <Button
                  type="submit"
                  disabled={
                    assignRole.isPending ||
                    newAssignRole.isPending ||
                    removeRole.isPending ||
                    addManager.isPending ||
                    addAdmin.isPending
                  }
                >
                  {tg('SUBMIT')}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
