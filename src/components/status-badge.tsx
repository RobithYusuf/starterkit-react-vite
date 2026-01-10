import { Badge } from '@/components/ui/badge';

interface StatusBadgeProps {
  status: boolean | string;
  activeText?: string;
  inactiveText?: string;
}

const statusConfig: Record<string, { variant: 'default' | 'secondary' | 'success' | 'destructive' | 'warning'; label: string }> = {
  active: { variant: 'success', label: 'Active' },
  inactive: { variant: 'destructive', label: 'Inactive' },
  success: { variant: 'success', label: 'Success' },
  pending: { variant: 'warning', label: 'Pending' },
  processing: { variant: 'default', label: 'Processing' },
  failed: { variant: 'destructive', label: 'Failed' },
  refunded: { variant: 'secondary', label: 'Refunded' },
  verified: { variant: 'success', label: 'Verified' },
};

export function StatusBadge({ status, activeText = 'Active', inactiveText = 'Inactive' }: StatusBadgeProps) {
  if (typeof status === 'boolean') {
    return (
      <Badge variant={status ? 'success' : 'destructive'}>
        {status ? activeText : inactiveText}
      </Badge>
    );
  }

  const config = statusConfig[status.toLowerCase()] || { variant: 'secondary' as const, label: status };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
