import { Badge } from '@/components/ui/badge';
import { SUPER_ADMIN_ROLE, SYSTEM_ROLES } from '@/config/permissions';

export function RoleBadge({ role }: { role: string }) {
  const variant =
    role === SUPER_ADMIN_ROLE ? 'default' : SYSTEM_ROLES.includes(role) ? 'secondary' : 'outline';
  return <Badge variant={variant}>{role}</Badge>;
}
