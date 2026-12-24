import type { NotificationProvider } from '@refinedev/core';
import { useToastStore } from '@/stores/toast-store';

/** Refine describes "Successfully created user" once more as "Success". */
const isRedundant = (description?: string) =>
  description === 'Success' || description === 'Successful';

/** Shows the messages Refine emits after mutations and failed requests. */
export const notificationProvider: NotificationProvider = {
  open: ({ key, type, message, description }) =>
    useToastStore.getState().add({
      id: key,
      type: type === 'progress' ? 'info' : type,
      title: message,
      message: isRedundant(description) ? undefined : description,
    }),
  close: (key) => useToastStore.getState().remove(key),
};
