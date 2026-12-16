import { useRSQuery } from '@rumsan/react-query';
import { useQuery, useMutation, UseQueryResult } from '@tanstack/react-query';
import { getRoleClient, getUserClient } from '@rumsan/sdk/clients';
import Swal from 'sweetalert2';
import { UUID } from 'crypto';
import { AssignRole, ListRole, User } from '@rumsan/sdk/types';
import { useTranslations } from 'next-intl';
import { resolveBackendErrorMessage } from '../../utils/i18n/backend-error';
import { toast } from 'react-toastify';

// export const useRoleList = (): any => {
//   const { queryClient, rumsanService } = useRSQuery();
//   const query = useQuery(
//     {
//       queryKey: ['get_all_roles'],
//       queryFn: () => rumsanService.role.listRole(),
//     },
//     queryClient,
//   );
//   return query;
// };

export const useUserCreate = () => {
  const { queryClient, rumsanService } = useRSQuery();
  const userClient = getUserClient(rumsanService.client);
  const t = useTranslations();

  return useMutation(
    {
      mutationKey: ['create_user'],
      mutationFn: userClient.createUser,
      onSuccess: () => {
        Swal.fire('Users Added Successfully', '', 'success');
        queryClient.invalidateQueries({
          queryKey: [
            'get_all_user',
            {
              exact: true,
            },
          ],
        });
      },
      onError: (error: any) => {
        const code = error?.response?.data?.code;
        const name = error?.response?.data?.name;
        const rawMessage = error.response.data.message.includes(
          'Unique constraint failed',
        )
          ? 'User already exist'
          : error.response.data.message;
        const errorMessage = resolveBackendErrorMessage(
          t,
          code || name,
          error?.response?.data?.params,
          ['USERS'],
          rawMessage,
        );
        Swal.fire(
          'Error',
          errorMessage || 'Encounter error on Creating Data',
          'error',
        );
      },
    },
    queryClient,
  );
};

export const useUsersList = (payload: any): UseQueryResult<any, Error> => {
  const { queryClient, rumsanService } = useRSQuery();
  const query = useQuery(
    {
      queryKey: ['get_all_user', payload],
      queryFn: () => rumsanService.user.listUsers(payload),
      staleTime: 10 * 60 * 1000, // 10 min
    },
    queryClient,
  );

  return query;
};

export const useUserUpdate = () => {
  const { queryClient, rumsanService } = useRSQuery();
  const userClient = getUserClient(rumsanService.client);
  const t = useTranslations();

  return useMutation(
    {
      mutationKey: ['update_user', 'uuid'],
      mutationFn: ({ uuid, payload }: { uuid: UUID; payload: User }) =>
        userClient.updateUser(uuid, payload),
      onSuccess: () => {
        Swal.fire(
          t('GLOBAL.USERS_UPDATED_SUCCESSFULLY' as never),
          '',
          'success',
        );
        queryClient.invalidateQueries({
          queryKey: [
            'get_all_user',
            {
              exact: true,
            },
          ],
        });
      },
      onError: (error: any) => {
        const code = error?.response?.data?.code;
        const name = error?.response?.data?.name;
        const rawMessage = error.response.data.message;
        const errorMessage = resolveBackendErrorMessage(
          t,
          code || name,
          error?.response?.data?.params,
          ['USERS'],
          rawMessage,
        );
        Swal.fire(
          t('GLOBAL.ERROR' as never),
          errorMessage || t('GLOBAL.ERROR_ON_CREATING_DATA' as never),
          'error',
        );
      },
    },
    queryClient,
  );
};

export const useRoleList = (payload?: ListRole): any => {
  const { queryClient, rumsanService } = useRSQuery();
  const query = useQuery(
    {
      queryKey: ['get_all_roles', payload],
      queryFn: () => rumsanService.role.listRole(payload),
      staleTime: 10 * 60 * 1000, // 10 min
    },
    queryClient,
  );
  return query;
};

export const useCreateRole = () => {
  const { queryClient, rumsanService } = useRSQuery();
  const roleClient = getRoleClient(rumsanService.client);
  const t = useTranslations();
  const query = useMutation(
    {
      mutationKey: ['create_role'],
      mutationFn: roleClient.createRole,
      onSuccess: () => {
        Swal.fire(t('GLOBAL.ROLES_ADDED_SUCCESSFULLY' as never), '', 'success');
        queryClient.invalidateQueries({
          queryKey: ['get_all_roles'],
        });
      },
      onError: (error: any) => {
        const code = error?.response?.data?.code;
        const name = error?.response?.data?.name;
        const errorMessage = resolveBackendErrorMessage(
          t,
          code || name,
          error?.response?.data?.params,
          ['USERS'],
          error.response.data.message,
        );
        Swal.fire(
          t('GLOBAL.ERROR' as never),
          errorMessage || t('GLOBAL.ERROR_ON_CREATING_DATA' as never),
          'error',
        );
      },
    },
    queryClient,
  );
  return query;
};

export const useEditRole = () => {
  const { queryClient, rumsanService } = useRSQuery();
  const roleClient = getRoleClient(rumsanService.client);
  const t = useTranslations();
  const query = useMutation(
    {
      mutationKey: ['edit_role'],

      mutationFn: ({ name, data }: { name: string; data: any }) =>
        roleClient.updateRole(name, data),
      onSuccess: () => {
        Swal.fire('Role Updated Successfully', '', 'success');
        queryClient.invalidateQueries({
          queryKey: ['get_all_roles'],
        });
      },
      onError: (error: any) => {
        const code = error?.response?.data?.code;
        const name = error?.response?.data?.name;
        const errorMessage = resolveBackendErrorMessage(
          t,
          code || name,
          error?.response?.data?.params,
          ['USERS'],
          error.response.data.message,
        );
        Swal.fire(
          'Error',
          errorMessage || 'Encounter error on Creating Data',
          'error',
        );
      },
    },
    queryClient,
  );
  return query;
};

export const useGetRole = (name: string) => {
  const { queryClient, rumsanService } = useRSQuery();
  const roleClient = getRoleClient(rumsanService.client);
  const query = useQuery(
    {
      queryKey: ['get_role', name],
      queryFn: () => roleClient.getRole(name),
    },
    queryClient,
  );
  return query;
};

export const useRolePermissions = (name: string) => {
  const { queryClient, rumsanService } = useRSQuery();
  const roleClient = getRoleClient(rumsanService.client);
  const query = useQuery(
    {
      queryKey: ['get_role_permissions', name],
      queryFn: () => roleClient.listPermissionsByRole(name),
      enabled: !!name,
    },
    queryClient,
  );
  return query;
};

export const useAssignRoleInProjects = () => {
  const { queryClient, rumsanService } = useRSQuery();
  const userClient = getUserClient(rumsanService.client);
  const t = useTranslations('USERS_DETAIL');

  return useMutation(
    {
      mutationKey: ['assign_role_in_project'],
      mutationFn: ({ uuid, data }: { uuid: UUID; data: AssignRole }) =>
        userClient.assignRoleInProject(uuid, data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['get_user_roles'] });
        queryClient.invalidateQueries({ queryKey: ['get_user_active_roles'] });
        toast.success(t('ROLE_ASSIGNED_SUCCESSFULLY'));
      },
      onError: () => {
        toast.error(t('ERROR_ASSIGNING_ROLE'));
      },
    },
    queryClient,
  );
};
export const useBulkProjectAssign = () => {
  const { queryClient, rumsanService } = useRSQuery();
  const userClient = getUserClient(rumsanService.client);
  const t = useTranslations('USERS_DETAIL');

  return useMutation(
    {
      mutationKey: ['assign_role_in_project'],
      mutationFn: ({ uuid, data }: { uuid: UUID; data: any }) =>
        userClient.bulkAssignRolesToUser(uuid, data),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['get_user_roles'] });
        queryClient.invalidateQueries({ queryKey: ['get_user_active_roles'] });
        toast.success(t('ROLE_ASSIGNED_SUCCESSFULLY'));
      },
      onError: () => {
        toast.error(t('ERROR_ASSIGNING_ROLE'));
      },
    },
    queryClient,
  );
};

/**
 * The logged-in user's own ability rules, from GET /users/me/abilities
 * (shared-auth). Without projectId: global roles only. With projectId: global +
 * that project's roles. Needs no 'read user' permission.
 * `uuid` is only part of the cache key, so a different login never reuses it.
 */
export const useMyAbilities = (
  uuid?: string,
  projectId?: string,
): UseQueryResult<{ rules: any[] }, Error> => {
  const { queryClient, rumsanService } = useRSQuery();
  return useQuery(
    {
      // Starts with 'get_user_active_roles' so the assign/remove role flows,
      // which invalidate that key, refresh these rules too.
      queryKey: [
        'get_user_active_roles',
        'me_abilities',
        uuid,
        projectId ?? 'global',
      ],
      enabled: !!uuid,
      queryFn: async () => {
        const res = await rumsanService.client.get('/users/me/abilities', {
          params: projectId ? { projectId } : {},
        });
        return res.data?.data;
      },
    },
    queryClient,
  );
};

export const useListActiveRoles = (uuid?: UUID): UseQueryResult<any, Error> => {
  const { queryClient, rumsanService } = useRSQuery();
  const userClient = getUserClient(rumsanService.client);
  const query = useQuery(
    {
      queryKey: ['get_user_active_roles', uuid],
      enabled: !!uuid,
      queryFn: () => userClient.listActiveRoles(uuid as UUID),
    },
    queryClient,
  );
  return query;
};

export const useUserAbilitiesInProject = (
  uuid?: string,
  xrefId?: string,
): UseQueryResult<any, Error> => {
  const { queryClient, rumsanService } = useRSQuery();
  const userClient = getUserClient(rumsanService.client);
  const query = useQuery(
    {
      queryKey: ['user_abilities_in_project', uuid, xrefId],
      queryFn: () =>
        userClient.getUserAbilitiesInProject(uuid as string, xrefId as string),
      enabled: !!uuid && !!xrefId,
    },
    queryClient,
  );
  return query;
};

export const useDeleteRole = () => {
  const { queryClient, rumsanService } = useRSQuery();
  const roleClient = getRoleClient(rumsanService.client);
  const t = useTranslations();
  const query = useMutation(
    {
      mutationKey: ['delete_role'],

      mutationFn: ({ name }: { name: string }) => roleClient.deleteRole(name),
      onSuccess: () => {
        Swal.fire(
          t('GLOBAL.ROLE_DELETED_SUCCESSFULLY' as never),
          '',
          'success',
        );
        queryClient.invalidateQueries({
          queryKey: ['get_all_roles'],
        });
      },
      onError: (error: any) => {
        const code = error?.response?.data?.code;
        const name = error?.response?.data?.name;
        const errorMessage = resolveBackendErrorMessage(
          t,
          code || name,
          error?.response?.data?.params,
          ['USERS'],
          error.response.data.message,
        );
        Swal.fire(
          t('GLOBAL.ERROR' as never),
          errorMessage || t('GLOBAL.ERROR_ON_DELETING_DATA' as never),
          'error',
        );
      },
    },
    queryClient,
  );
  return query;
};

export const useGetUserStats = () => {
  const { queryClient, rumsanService } = useRSQuery();
  const query = useQuery(
    {
      queryKey: ['get_user_stats'],
      queryFn: () => rumsanService.client.get('users/stats'),
      staleTime: 10 * 60 * 1000, // 10 min
    },
    queryClient,
  );
  return query;
};
