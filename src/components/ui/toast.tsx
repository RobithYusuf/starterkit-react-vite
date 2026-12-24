import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToastStore, type Toast, type ToastType } from '@/stores';

const DURATION = 5000;

const TOAST_STYLES: Record<ToastType, { icon: LucideIcon; className: string }> = {
  success: { icon: CircleCheck, className: 'bg-success text-success-foreground' },
  error: { icon: CircleAlert, className: 'bg-destructive text-destructive-foreground' },
  warning: { icon: TriangleAlert, className: 'bg-warning text-warning-foreground' },
  info: { icon: Info, className: 'bg-primary text-primary-foreground' },
};

function ToastItem({ toast }: { toast: Toast }) {
  const remove = useToastStore((state) => state.remove);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const { icon: Icon, className } = TOAST_STYLES[toast.type];

  // Depends on the whole toast, so replacing one with the same id restarts the clock.
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => remove(toast.id), DURATION);
    return () => clearTimeout(timer);
  }, [paused, remove, toast]);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      className="pointer-events-auto flex items-start gap-3 rounded-lg border bg-popover p-3 text-popover-foreground shadow-lg duration-200 animate-in fade-in slide-in-from-top-2"
    >
      <span className={cn('shrink-0 rounded-full p-1', className)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1 wrap-anywhere text-sm">
        <p className="font-medium leading-6">{toast.title}</p>
        {toast.message && <p className="text-muted-foreground">{toast.message}</p>}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => remove(toast.id)}
        className="shrink-0 cursor-pointer rounded p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

/**
 * Renders the toasts from `useToastStore`. Both live regions stay mounted,
 * because screen readers ignore regions that appear together with their text.
 * `aria-live` also keeps them exposed while a modal dialog hides the page.
 */
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const renderToasts = (items: Toast[]) => items.map((item) => <ToastItem key={item.id} toast={item} />);

  return (
    <div
      // Otherwise dismissing a toast counts as a click outside and closes the open dialog.
      onPointerDown={(event) => event.stopPropagation()}
      className="pointer-events-none fixed inset-x-4 top-4 z-[100] mx-auto max-w-sm"
    >
      <div aria-live="assertive" className="space-y-2">
        {renderToasts(toasts.filter((item) => item.type === 'error'))}
      </div>
      <div aria-live="polite" className="space-y-2 not-empty:mt-2">
        {renderToasts(toasts.filter((item) => item.type !== 'error'))}
      </div>
    </div>
  );
}
