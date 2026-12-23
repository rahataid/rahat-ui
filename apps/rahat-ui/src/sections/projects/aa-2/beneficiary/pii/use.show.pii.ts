import { useParams } from 'next/navigation';
import { UUID } from 'crypto';
import { useTabConfiguration } from '@rahat-ui/query';
import { BENEFICIARY_PII_CONFIG, isPiiVisible } from './pii.config';

/** `false` while loading, if the request fails, or with no setting. */
export function useShowPii(): boolean {
  const { id } = useParams();
  const { data } = useTabConfiguration(id as UUID, BENEFICIARY_PII_CONFIG);
  return isPiiVisible(data?.value);
}
