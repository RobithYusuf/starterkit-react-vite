import { Badge } from '@/components/ui/badge';
import type { UserStatus } from '@/types';

export function StatusBadge({ status }: { status: UserStatus }) {
  return status === 'active' ? (
    <Badge variant="success">Active</Badge>
  ) : (
    <Badge variant="secondary">Inactive</Badge>
  );
}
