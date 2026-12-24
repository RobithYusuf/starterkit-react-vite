import { useLogout, type HttpError } from '@refinedev/core';
import {
  CircleAlert,
  FileQuestionMark,
  House,
  LogOut,
  RotateCw,
  ShieldX,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

interface ErrorPageProps {
  icon: LucideIcon;
  code?: string;
  title: string;
  description: string;
  action?: ReactNode;
}

const homeLink = (
  <Button asChild>
    <Link to="/">
      <House aria-hidden />
      Go to home
    </Link>
  </Button>
);

function ErrorPage({ icon: Icon, code, title, description, action = homeLink }: ErrorPageProps) {
  return (
    <div className="grid min-h-[60dvh] place-items-center">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <Icon aria-hidden className="size-10 text-muted-foreground" />
        <div className="space-y-2">
          {code && <p className="text-sm font-medium text-muted-foreground">Error {code}</p>}
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
    </div>
  );
}

export function ForbiddenPage() {
  return (
    <ErrorPage
      icon={ShieldX}
      code="403"
      title="You do not have access"
      description="Your role does not include this page. Ask an administrator if you need it."
    />
  );
}

export function NotFoundPage() {
  return (
    <ErrorPage
      icon={FileQuestionMark}
      code="404"
      title="Page not found"
      description="The page does not exist, or it has been moved."
    />
  );
}

interface SessionErrorPageProps {
  /** The `HttpError` of the session request. */
  error: unknown;
  onRetry: () => void;
}

/** Shown when the session could not be loaded, so nobody is signed out by a network problem. */
export function SessionErrorPage({ error, onRetry }: SessionErrorPageProps) {
  const { mutate: logout, isPending } = useLogout();
  const { statusCode, message } = error as Partial<HttpError>;
  const retry = (
    <Button onClick={onRetry}>
      <RotateCw aria-hidden />
      Try again
    </Button>
  );

  if (!statusCode) {
    return (
      <ErrorPage
        icon={WifiOff}
        title="Could not reach the server"
        description="Check your connection and try again."
        action={retry}
      />
    );
  }
  // The server did answer, for example that this account is suspended.
  return (
    <ErrorPage
      icon={CircleAlert}
      code={String(statusCode)}
      title="Could not load your account"
      description={message || 'Something went wrong.'}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {retry}
          <Button variant="outline" disabled={isPending} onClick={() => logout()}>
            <LogOut aria-hidden />
            Sign out
          </Button>
        </div>
      }
    />
  );
}
