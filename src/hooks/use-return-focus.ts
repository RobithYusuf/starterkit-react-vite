import { useState } from 'react';

/**
 * Radix returns the focus to `Dialog.Trigger` only. Dialogs that are opened from
 * state have none, and closing them would drop the focus on the page body. The
 * main content takes over when the opener is gone, such as an item of a closed menu.
 *
 * Call this in a component that mounts when the dialog opens, and pass the result
 * to `onCloseAutoFocus`.
 */
export function useReturnFocus(onCloseAutoFocus?: (event: Event) => void) {
  // Read while rendering: an `autoFocus` inside the dialog moves the focus before effects run.
  const [opener] = useState(() => document.activeElement);

  return (event: Event) => {
    onCloseAutoFocus?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    const canReturn = opener instanceof HTMLElement && opener.isConnected && opener !== document.body;
    (canReturn ? opener : document.getElementById('main'))?.focus();
  };
}
