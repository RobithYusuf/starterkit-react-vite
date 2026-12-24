import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { ConfirmDialog } from './confirm-dialog';

function setup(onConfirm: () => unknown) {
  const onOpenChange = vi.fn();
  render(<ConfirmDialog open title="Delete user?" onOpenChange={onOpenChange} onConfirm={onConfirm} />);
  return { onOpenChange, user: userEvent.setup() };
}

test('focuses Cancel first', () => {
  setup(vi.fn());
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
});

test('closes after a successful confirm', async () => {
  const { onOpenChange, user } = setup(() => Promise.resolve());
  await user.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
});

test('cannot be closed or confirmed twice while processing', async () => {
  let resolve = () => {};
  const onConfirm = vi.fn(() => new Promise<void>((done) => (resolve = done)));
  const { onOpenChange, user } = setup(onConfirm);
  await user.click(screen.getByRole('button', { name: 'Confirm' }));

  const processing = screen.getByRole('button', { name: 'Processing...' });
  expect(processing).toHaveFocus();
  await user.click(processing);
  await user.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onOpenChange).not.toHaveBeenCalled();

  await act(async () => resolve());
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
});

test('stays open and allows a retry when confirming fails', async () => {
  const onConfirm = vi.fn().mockRejectedValueOnce(new Error('Server error')).mockResolvedValueOnce(null);
  const { onOpenChange, user } = setup(onConfirm);
  await user.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(onOpenChange).not.toHaveBeenCalled();

  await user.click(screen.getByRole('button', { name: 'Confirm' }));
  expect(onConfirm).toHaveBeenCalledTimes(2);
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
});
