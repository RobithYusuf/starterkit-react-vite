import { LoaderCircle } from 'lucide-react';

export function FullPageLoader() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-background">
      <LoaderCircle aria-hidden className="size-8 animate-spin text-primary" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
