import { useEffect, useState } from 'react';
import { z } from 'zod';
import { readJson, writeJson } from '@/lib/storage';

const COLLAPSED_KEY = 'starterkit:sidebar-collapsed';
/** Tailwind's `lg` breakpoint, where the static sidebar replaces the drawer. */
const DESKTOP_QUERY = '(min-width: 64rem)';

export function useSidebar() {
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [isCollapsed, setCollapsed] = useState(
    () => readJson(localStorage, COLLAPSED_KEY, z.boolean()) ?? false,
  );

  // Otherwise the hidden drawer would keep the page locked after rotating a tablet.
  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const closeOnDesktop = () => {
      if (query.matches) setDrawerOpen(false);
    };
    query.addEventListener('change', closeOnDesktop);
    return () => query.removeEventListener('change', closeOnDesktop);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed(!isCollapsed);
    writeJson(localStorage, COLLAPSED_KEY, !isCollapsed);
  };

  return { isDrawerOpen, setDrawerOpen, isCollapsed, toggleCollapsed };
}
