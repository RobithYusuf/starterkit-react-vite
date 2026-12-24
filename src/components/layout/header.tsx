import { useGetIdentity, useLogout } from '@refinedev/core';
import { LogOut, Menu, Monitor, Search, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { isDemoAuth } from '@/config/env';
import { confirmLeave } from '@/hooks/use-unsaved-changes';
import { useThemeStore, type Theme } from '@/stores';
import type { Identity } from '@/types';
import { THEME_OPTIONS } from './theme-options';

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

function DemoBadge() {
  return (
    // A popover instead of a tooltip, so the explanation also opens on touch screens.
    <Popover>
      <PopoverTrigger className="cursor-pointer rounded-md bg-warning px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-warning-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
        Demo mode
      </PopoverTrigger>
      <PopoverContent aria-label="About demo mode" className="text-sm">
        Sign-in is simulated in this browser and protects nothing. Connect a real backend before you
        use real data.
      </PopoverContent>
    </Popover>
  );
}

function ThemeMenu() {
  const { theme, setTheme } = useThemeStore();
  const CurrentIcon = THEME_OPTIONS.find((option) => option.value === theme)?.icon ?? Monitor;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme">
          <CurrentIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { data: identity } = useGetIdentity<Identity | null>();
  const { mutate: logout, isPending } = useLogout();
  const name = identity?.name ?? 'Account';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-10 gap-2 px-1 sm:px-2">
          <UserAvatar name={name} src={identity?.avatar_url} className="size-8" />
          <span className="sr-only max-w-40 truncate md:not-sr-only">{name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <span className="block truncate">{name}</span>
          <span className="block truncate text-xs font-normal text-muted-foreground">
            {identity?.role}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserRound aria-hidden />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isPending} onSelect={() => confirmLeave(() => logout())}>
          <LogOut aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface HeaderProps {
  onOpenNavigation: () => void;
  onOpenSearch: () => void;
}

export function Header({ onOpenNavigation, onOpenSearch }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-1 border-b bg-background px-3 sm:gap-2 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation"
        aria-haspopup="dialog"
        onClick={onOpenNavigation}
      >
        <Menu aria-hidden />
      </Button>
      <Button
        variant="outline"
        className="px-2.5 text-muted-foreground sm:w-56 sm:justify-start"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={onOpenSearch}
      >
        <Search aria-hidden />
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd
          aria-hidden
          className="ml-auto hidden rounded border bg-muted px-1.5 font-sans text-xs sm:inline"
        >
          {SHORTCUT}
        </kbd>
      </Button>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        {isDemoAuth && <DemoBadge />}
        <ThemeMenu />
        <UserMenu />
      </div>
    </header>
  );
}
