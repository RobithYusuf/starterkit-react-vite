import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { toast, useToastStore } from '@/stores';
import { Dialog, DialogContent, DialogTitle } from './dialog';
import { Toaster } from './toast';

beforeEach(() => useToastStore.setState({ toasts: [] }));

test('announces errors assertively and the rest politely', () => {
  render(<Toaster />);
  act(() => {
    toast.error('Failed');
    toast.success('Saved');
  });
  expect(screen.getByText('Failed').closest('[aria-live]')).toHaveAttribute('aria-live', 'assertive');
  expect(screen.getByText('Saved').closest('[aria-live]')).toHaveAttribute('aria-live', 'polite');
});

test('can be dismissed', async () => {
  render(<Toaster />);
  act(() => toast.info('Hello'));
  await userEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
  expect(screen.queryByText('Hello')).not.toBeInTheDocument();
});

test('disappears on its own, but not while hovered or focused', () => {
  vi.useFakeTimers();
  render(<Toaster />);
  act(() => toast.info('Hello'));
  const title = screen.getByText('Hello');
  const button = screen.getByRole('button', { name: 'Dismiss notification' });

  fireEvent.mouseEnter(title.parentElement!.parentElement!);
  act(() => vi.advanceTimersByTime(60_000));
  expect(title).toBeInTheDocument();

  act(() => button.focus());
  fireEvent.mouseLeave(title.parentElement!.parentElement!);
  act(() => vi.advanceTimersByTime(60_000));
  expect(title).toBeInTheDocument();

  act(() => button.blur());
  act(() => vi.advanceTimersByTime(5000));
  expect(title).not.toBeInTheDocument();
});

test('stays usable above an open dialog and does not close it', async () => {
  const onOpenChange = vi.fn();
  render(
    <>
      <Toaster />
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Edit</DialogTitle>
        </DialogContent>
      </Dialog>
    </>,
  );
  act(() => toast.error('Failed'));
  // Found by role, so the modal dialog did not hide it from assistive technology.
  // The check is off because jsdom does not load the `pointer-events-auto` class.
  await userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never }).click(screen.getByRole('button', { name: 'Dismiss notification' }));
  expect(screen.queryByText('Failed')).not.toBeInTheDocument();
  expect(onOpenChange).not.toHaveBeenCalled();
});
