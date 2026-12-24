import { afterEach, expect, it, vi } from 'vitest';
import { toast, useToastStore } from './toast-store';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('works on plain HTTP, where `crypto.randomUUID` does not exist', () => {
  vi.stubGlobal('crypto', {});
  toast.success('One');
  toast.success('Two');
  const { toasts } = useToastStore.getState();
  expect(toasts.map((item) => item.title)).toEqual(['One', 'Two']);
  expect(new Set(toasts.map((item) => item.id)).size).toBe(2);
});
