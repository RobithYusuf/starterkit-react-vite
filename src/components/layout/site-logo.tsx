import { useSiteSettings } from '@/hooks/use-site-settings';
import { resolveImageUrl } from '@/lib/safe-url';
import { cn } from '@/lib/utils';

interface SiteLogoProps {
  /** Leaves only the mark visible. The name stays available to screen readers. */
  markOnly?: boolean;
  className?: string;
}

/** Logo and site name as chosen in Settings, or the initial when there is no logo. */
export function SiteLogo({ markOnly = false, className }: SiteLogoProps) {
  const { site_name, site_logo, site_logo_style } = useSiteSettings();
  const src = resolveImageUrl(site_logo);
  const hideName = markOnly || (src !== '' && site_logo_style === 'icon_only');

  return (
    <span className={cn('flex min-w-0 items-center gap-2 text-lg font-bold', className)}>
      {src ? (
        <img
          src={src}
          alt=""
          className={cn('h-8 object-contain', markOnly ? 'max-w-8' : 'max-w-28')}
        />
      ) : (
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"
        >
          {site_name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className={hideName ? 'sr-only' : 'truncate'}>{site_name}</span>
    </span>
  );
}
