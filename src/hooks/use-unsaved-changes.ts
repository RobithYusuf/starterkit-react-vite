import { useEffect, useRef } from 'react';
import { create } from 'zustand';

/** One entry per mounted form with unsaved input. A page can have several forms. */
const dirtyForms = new Set<symbol>();

export const hasUnsavedChanges = () => dirtyForms.size > 0;

const warnBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

/**
 * Asks for confirmation before the tab is closed or reloaded, or another page is
 * opened (see `UnsavedChangesDialog`), while a form has unsaved changes.
 *
 * Returns `leave`, for forms that open another page after saving. It skips the
 * question, and does nothing if the user already left while the form was saving.
 */
export function useUnsavedChanges(isDirty: boolean): (navigate: () => void) => void {
  const isMounted = useRef(false);
  const entry = useRef<symbol>(undefined);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const form = Symbol('form');
    entry.current = form;
    dirtyForms.add(form);
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => {
      dirtyForms.delete(form);
      if (!hasUnsavedChanges()) window.removeEventListener('beforeunload', warnBeforeUnload);
    };
  }, [isDirty]);

  return (navigate) => {
    if (!isMounted.current) return;
    if (entry.current) dirtyForms.delete(entry.current);
    navigate();
  };
}

interface PendingLeaveState {
  /** Waits for the answer in `UnsavedChangesDialog`. */
  action: (() => void) | null;
}

export const usePendingLeave = create<PendingLeaveState>()(() => ({ action: null }));

/** For leaving in another way than by navigation, such as signing out. */
export function confirmLeave(action: () => void): void {
  if (hasUnsavedChanges()) usePendingLeave.setState({ action });
  else action();
}
