import { Component, type ReactNode } from 'react';
import { RotateCcw, RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** How Chrome, Firefox, Safari and Vite word a chunk that could not be loaded. */
const CHUNK_ERROR =
  /dynamically imported module|importing a module script failed|unable to preload css|not a valid javascript mime type/i;

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  /** Wrapped, because any value can be thrown, including `null`. */
  caught: { error: unknown } | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { caught: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { caught: { error } };
  }

  render() {
    const { caught } = this.state;
    if (!caught) return this.props.children;

    const details = caught.error instanceof Error ? caught.error.message : String(caught.error);
    // `React.lazy` remembers a failed import, so only a reload can fix it.
    const isChunkError = CHUNK_ERROR.test(details);

    return (
      <div className="grid min-h-[60dvh] place-items-center p-4">
        <div role="alert" className="flex w-full max-w-md flex-col items-center gap-4 text-center">
          <TriangleAlert aria-hidden className="size-10 text-destructive" />
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">
              {isChunkError ? 'This page could not be loaded' : 'Something went wrong'}
            </h1>
            <p className="text-muted-foreground">
              {isChunkError
                ? 'A new version may have been released, or the connection was lost. Reload to continue.'
                : 'An unexpected error occurred. Try again, or reload the page if it keeps happening.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => window.location.reload()}>
              <RefreshCw aria-hidden />
              Reload page
            </Button>
            {!isChunkError && (
              <Button variant="outline" onClick={() => this.setState({ caught: null })}>
                <RotateCcw aria-hidden />
                Try again
              </Button>
            )}
          </div>
          {import.meta.env.DEV && (
            <pre className="max-h-48 w-full overflow-auto rounded-md bg-muted p-3 text-left text-xs whitespace-pre-wrap">
              {details}
            </pre>
          )}
        </div>
      </div>
    );
  }
}
