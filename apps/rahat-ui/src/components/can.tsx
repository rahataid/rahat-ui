import { useProjectAbility } from '../providers/project-ability-provider';

export const useCan = (action: string, subject: string, exact = false) => {
  const { ability, isLoading } = useProjectAbility();

  //checking  explicitly for exact match of action and subject
  const can = exact
    ? ability.rules.some(
        (r) => !r.inverted && r.action === action && r.subject === subject,
      )
    : ability.can(action, subject);
  return { can, isLoading };
};

type CanProps = {
  action: string;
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
