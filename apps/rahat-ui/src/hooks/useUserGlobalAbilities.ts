import { createMongoAbility, MongoAbility } from '@casl/ability';
import { useMyAbilities } from '@rahat-ui/query';
import { useUserStore } from '@rumsan/react-query';
import { useMemo } from 'react';

/**
 * Global (platform) abilities of the logged-in user, built live from
 * GET /users/me/abilities (shared-auth, global roles only: `xrefId: null`).
 * Unlike the JWT snapshot, this reflects role edits without logout, and unlike
 * /users/:uuid/roles it needs no 'read user' permission.
 */
export const useUserGlobalAbilities = (): {
  ability: MongoAbility;
  isLoading: boolean;
} => {
  const uuid = useUserStore((state) => state.user?.data?.uuid);
  const { data, isLoading } = useMyAbilities(uuid);

  const ability = useMemo(
    () => createMongoAbility(Array.isArray(data?.rules) ? data.rules : []),
    [data],
  );

  return { ability, isLoading };
};
