import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ALL_PERMISSIONS,
  hasPermission,
  PERMISSION_GROUPS,
  WILDCARD_PERMISSION,
  type PermissionAction,
} from '@/config/permissions';

const ACTIONS: { action: PermissionAction; label: string }[] = [
  { action: 'view', label: 'View' },
  { action: 'create', label: 'Create' },
  { action: 'update', label: 'Update' },
  { action: 'delete', label: 'Delete' },
];

interface PermissionMatrixProps {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

export function PermissionMatrix({ value, onChange, disabled = false }: PermissionMatrixProps) {
  const isWildcard = value.includes(WILDCARD_PERMISSION);
  const isLocked = disabled || isWildcard;
  const known: readonly string[] = ALL_PERMISSIONS;
  const unknown = value.filter((item) => item !== WILDCARD_PERMISSION && !known.includes(item));

  // Both keep permissions this app does not know, they may belong to another client.
  const add = (permissions: string[]) => onChange([...new Set([...value, ...permissions])]);
  const remove = (permissions: string[]) =>
    onChange(value.filter((item) => !permissions.includes(item)));

  return (
    <div className="space-y-2">
      <Table>
        <TableCaption className="sr-only">Permissions per resource</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Resource</TableHead>
            <TableHead scope="col" className="px-1 text-center">
              All
            </TableHead>
            {ACTIONS.map(({ action, label }) => (
              <TableHead key={action} scope="col" className="px-1 text-center">
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {PERMISSION_GROUPS.map(({ resource, label, actions }) => {
            const available: readonly PermissionAction[] = actions;
            const all = available.map((action) => `${resource}.${action}`);
            const granted = all.filter((permission) => hasPermission(value, permission));
            const allGranted = granted.length === all.length;

            const toggle = (action: PermissionAction, checked: boolean) => {
              const permission = `${resource}.${action}`;
              // Changing something you cannot see makes no sense, so `view` leads.
              if (checked) add([`${resource}.view`, permission]);
              else remove(action === 'view' ? all : [permission]);
            };

            return (
              <TableRow key={resource}>
                <TableHead scope="row" className="text-foreground">
                  {label}
                </TableHead>
                <TableCell className="px-1 text-center">
                  <Checkbox
                    aria-label={`${label}: all permissions`}
                    disabled={isLocked}
                    checked={allGranted || (granted.length > 0 && 'indeterminate')}
                    onCheckedChange={() => (allGranted ? remove(all) : add(all))}
                  />
                </TableCell>
                {ACTIONS.map(({ action, label: actionLabel }) => (
                  <TableCell key={action} className="px-1 text-center">
                    {available.includes(action) ? (
                      <Checkbox
                        aria-label={`${label}: ${actionLabel.toLowerCase()}`}
                        disabled={isLocked}
                        checked={hasPermission(value, `${resource}.${action}`)}
                        onCheckedChange={(checked) => toggle(action, checked === true)}
                      />
                    ) : (
                      <span className="text-muted-foreground">
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">Not available</span>
                      </span>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {isWildcard && (
        <p className="text-sm text-muted-foreground">
          This role has full access, including permissions that are added later.
        </p>
      )}
      {unknown.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Also granted, but not managed here: {unknown.join(', ')}. Saving keeps them.
        </p>
      )}
    </div>
  );
}
