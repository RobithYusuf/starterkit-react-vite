import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { getPageTitle } from '@/config/navigation';
import { useSiteSettings } from '@/hooks/use-site-settings';

/** Applies the page title, the site name and the brand color to the document. */
export function SiteBranding({ children }: { children: ReactNode }) {
  const { site_name, accent } = useSiteSettings();
  const pageTitle = getPageTitle(useLocation().pathname);

  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · ${site_name}` : site_name;
  }, [pageTitle, site_name]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  return children;
}
