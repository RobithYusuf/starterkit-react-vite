import { useEffect, useRef } from 'react';
import { useBlocker, type BlockerFunction } from 'react-router';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { hasUnsavedChanges, usePendingLeave } from '@/hooks/use-unsaved-changes';

const shouldBlock: BlockerFunction = ({ currentLocation, nextLocation }) =>
  // Same page: only the query changed, for example another settings tab.
  nextLocation.pathname !== currentLocation.pathname &&
  // The session is over, so the changes cannot be saved anymore.
  nextLocation.pathname !== '/login' &&
  hasUnsavedChanges();

/** Render once: a router supports a single blocker. Forms opt in with `useUnsavedChanges`. */
export function UnsavedChangesDialog() {
  const blocker = useBlocker(shouldBlock);
  const pendingAction = usePendingLeave((state) => state.action);
  const isLeaving = useRef(false);
  const isOpen = blocker.state === 'blocked' || pendingAction !== null;

  useEffect(() => {
    if (isOpen) isLeaving.current = false;
  }, [isOpen]);

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (open) return;
        usePendingLeave.setState({ action: null });
        // The dialog also closes after confirming, and a reset would block again.
        if (!isLeaving.current) blocker.reset?.();
      }}
      type="warning"
      title="Discard unsaved changes?"
      description="What you entered on this page will be lost."
      confirmText="Discard changes"
      cancelText="Keep editing"
      onConfirm={() => {
        isLeaving.current = true;
        if (pendingAction) pendingAction();
        else blocker.proceed?.();
      }}
    />
  );
}
