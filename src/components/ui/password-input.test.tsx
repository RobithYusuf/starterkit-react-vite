import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { PasswordInput } from './password-input';

test('shows and hides the password without losing it', async () => {
  const user = userEvent.setup();
  render(<PasswordInput aria-label="Password" />);
  const input = screen.getByLabelText('Password');
  await user.type(input, 'secret');
  expect(input).toHaveAttribute('type', 'password');

  await user.click(screen.getByRole('button', { name: 'Show password' }));
  expect(input).toHaveAttribute('type', 'text');
  expect(input).toHaveValue('secret');

  await user.click(screen.getByRole('button', { name: 'Hide password' }));
  expect(input).toHaveAttribute('type', 'password');
});

test('the toggle does not submit the form and follows disabled', () => {
  render(<PasswordInput aria-label="Password" disabled />);
  const toggle = screen.getByRole('button', { name: 'Show password' });
  expect(toggle).toHaveAttribute('type', 'button');
  expect(toggle).toBeDisabled();
});
