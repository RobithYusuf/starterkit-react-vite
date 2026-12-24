import { useCan, useList, useLogout } from '@refinedev/core';
import { Command } from 'cmdk';
import { LogOut, Search, ShieldPlus, UserPlus, UserRound, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { THEME_OPTIONS } from '@/components/layout/theme-options';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { NAVIGATION } from '@/config/navigation';
import { useDebounce } from '@/hooks/use-debounce';
import { confirmLeave } from '@/hooks/use-unsaved-changes';
import { useThemeStore } from '@/stores';
import type { User } from '@/types';

const MIN_SEARCH_LENGTH = 2;

const PAGES = NAVIGATION.flatMap((group) => group.items);

const CREATE_ACTIONS = [
  { title: 'Create user', href: '/users/create', icon: UserPlus, resource: 'users' },
  { title: 'Create role', href: '/roles/create', icon: ShieldPlus, resource: 'roles' },
];

function PaletteGroup({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    // Items check their own permission, so a group without items hides itself.
    <Command.Group
      heading={heading}
      className="hidden p-1 has-[[cmdk-item]]:block [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
    >
      {children}
    </Command.Group>
  );
}

interface PaletteItemProps {
  icon: LucideIcon;
  value?: string;
  keywords?: string[];
  onSelect: () => void;
  children: ReactNode;
}

function PaletteItem({ icon: Icon, children, ...props }: PaletteItemProps) {
  return (
    <Command.Item
      className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
      {...props}
    >
      <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      {children}
    </Command.Item>
  );
}

interface PermittedItemProps extends PaletteItemProps {
  resource: string;
  action: 'list' | 'create';
}

function PermittedItem({ resource, action, ...props }: PermittedItemProps) {
  const { data } = useCan({ resource, action });
  return data?.can ? <PaletteItem {...props} /> : null;
}

function PaletteContent({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { mutate: logout } = useLogout();
  const setTheme = useThemeStore((state) => state.setTheme);
  const [search, setSearch] = useState('');

  const term = search.trim();
  const debouncedTerm = useDebounce(term);
  const { data: usersAccess } = useCan({ resource: 'users', action: 'list' });
  const canSearchUsers = Boolean(usersAccess?.can);
  const { result, query } = useList<User>({
    resource: 'users',
    filters: [{ field: 'search', operator: 'contains', value: debouncedTerm }],
    pagination: { currentPage: 1, pageSize: 5 },
    queryOptions: { enabled: canSearchUsers && debouncedTerm.length >= MIN_SEARCH_LENGTH },
    // The palette shows the error itself.
    errorNotification: false,
  });
  const wantsUsers = canSearchUsers && term.length >= MIN_SEARCH_LENGTH;
  const isSearching = wantsUsers && (term !== debouncedTerm || query.isFetching);
  const hasFailed = wantsUsers && !isSearching && query.isError;

  const run = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    // The vim bindings use Ctrl+K for "previous item", which would stop the shortcut from closing.
    <Command label="Command palette" loop vimBindings={false}>
      <div className="flex items-center gap-2 border-b pr-12 pl-4">
        <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <Command.Input
          autoFocus
          value={search}
          onValueChange={(value) => setSearch(value.trimStart())}
          placeholder={canSearchUsers ? 'Search pages, actions and users' : 'Search pages and actions'}
          className="h-12 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
        />
      </div>
      <Command.List className="max-h-[min(24rem,60dvh)] overflow-y-auto p-1">
        {!isSearching && !hasFailed && (
          <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
            No results found.
          </Command.Empty>
        )}
        <PaletteGroup heading="Pages">
          {PAGES.map((page) => (
            <PermittedItem
              key={page.href}
              resource={page.resource}
              action="list"
              icon={page.icon}
              keywords={page.keywords}
              onSelect={run(() => navigate(page.href))}
            >
              {page.title}
            </PermittedItem>
          ))}
        </PaletteGroup>
        <PaletteGroup heading="Actions">
          {CREATE_ACTIONS.map((action) => (
            <PermittedItem
              key={action.href}
              resource={action.resource}
              action="create"
              icon={action.icon}
              keywords={['new', 'add']}
              onSelect={run(() => navigate(action.href))}
            >
              {action.title}
            </PermittedItem>
          ))}
          <PaletteItem
            icon={LogOut}
            keywords={['logout', 'log out', 'exit']}
            onSelect={run(() => confirmLeave(() => logout()))}
          >
            Sign out
          </PaletteItem>
        </PaletteGroup>
        <PaletteGroup heading="Theme">
          {THEME_OPTIONS.map((option) => (
            <PaletteItem
              key={option.value}
              icon={option.icon}
              value={`${option.label} theme`}
              keywords={['appearance', 'mode']}
              onSelect={run(() => setTheme(option.value))}
            >
              {option.label} theme
            </PaletteItem>
          ))}
        </PaletteGroup>
        {wantsUsers && (
          <PaletteGroup heading="Users">
            {result.data.map((user) => (
              <PaletteItem
                key={user.id}
                icon={UserRound}
                // The server already matched the term, possibly in a field that is not
                // shown. Including it here keeps cmdk from filtering the result out.
                value={`user-${user.id} ${debouncedTerm}`}
                onSelect={run(() => navigate(`/users/show/${user.id}`))}
              >
                <span className="min-w-0">
                  <span className="block truncate">{user.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
                </span>
              </PaletteItem>
            ))}
          </PaletteGroup>
        )}
      </Command.List>
      <div role="status" className="text-sm text-muted-foreground">
        {isSearching && <p className="border-t px-4 py-2">Searching users…</p>}
        {hasFailed && (
          <p className="flex items-center justify-between gap-2 border-t px-4 py-2">
            Users could not be searched.
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </p>
        )}
      </div>
    </Command>
  );
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isShortcut =
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'k';
      // An editor may already use the shortcut, for example to insert a link.
      if (!isShortcut || event.defaultPrevented) return;
      event.preventDefault();
      if (!event.repeat) onOpenChange(!open);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="top-[10dvh] translate-y-0 gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <PaletteContent onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
