import { LayoutDashboard, Settings, Shield, Users, type LucideIcon } from 'lucide-react';

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Resource from `permissions.ts`. The item is hidden without its `view` permission. */
  resource: string;
  /** Extra words that should find this page in the command palette. */
  keywords?: string[];
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Drives the sidebar, the command palette and the title of the browser tab. */
export const NAVIGATION: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        title: 'Dashboard',
        href: '/',
        icon: LayoutDashboard,
        resource: 'dashboard',
        keywords: ['home', 'stats'],
      },
    ],
  },
  {
    title: 'System',
    items: [
      {
        title: 'Users',
        href: '/users',
        icon: Users,
        resource: 'users',
        keywords: ['accounts', 'people', 'members'],
      },
      {
        title: 'Roles',
        href: '/roles',
        icon: Shield,
        resource: 'roles',
        keywords: ['permissions', 'access'],
      },
      {
        title: 'Settings',
        href: '/settings',
        icon: Settings,
        resource: 'settings',
        keywords: ['branding', 'mail', 'notifications'],
      },
    ],
  },
];

/** Pages outside the navigation that need a title as well. */
const OTHER_PAGES = [
  { title: 'Profile', href: '/profile' },
  { title: 'Sign in', href: '/login' },
];

/** The title of a page or of the section it belongs to: `/users/edit/5` is "Users". */
export function getPageTitle(pathname: string): string | undefined {
  return [...NAVIGATION.flatMap((group) => group.items), ...OTHER_PAGES].find(
    ({ href }) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`)),
  )?.title;
}
