import { useProjectAbility } from '../providers/project-ability-provider';

/** `action` can be one action or a list: passes if the user has any of them. */
export const useCan = (
  action: string | string[],
  subject: string,
  exact = false,
) => {
  const { ability, isLoading } = useProjectAbility();
  const actions = Array.isArray(action) ? action : [action];
  return { can: actions.some((a) => ability.can(a, subject)), isLoading };
};

type CanProps = {
  action: string | string[];
  subject: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  loadingFallback?: React.ReactNode;
};

export function Can({
  action,
  subject,
  children,
  fallback = null,
  loadingFallback = null,
}: CanProps) {
  const { can, isLoading } = useCan(action, subject);
  if (isLoading) return <>{loadingFallback}</>;
  return <>{can ? children : fallback}</>;
}
