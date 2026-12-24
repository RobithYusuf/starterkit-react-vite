import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { FormField } from './form-field';
import { Input } from './input';
import { Switch } from './switch';

test('connects label, hint and error to the control', () => {
  render(
    <FormField label="Email" hint="Work address" error="Email is required" required>
      {(field) => <Input {...field} />}
    </FormField>,
  );
  const input = screen.getByRole('textbox', { name: 'Email' });
  expect(input).toHaveAccessibleDescription('Work address Email is required');
  expect(input).toBeInvalid();
  expect(input).toBeRequired();
});

test('leaves the aria attributes out when there is nothing to say', () => {
  render(<FormField label="Email">{(field) => <Input {...field} />}</FormField>);
  const input = screen.getByLabelText('Email');
  expect(input).not.toHaveAttribute('aria-invalid');
  expect(input).not.toHaveAttribute('aria-describedby');
  expect(input).not.toHaveAttribute('aria-required');
});

test('the label operates a switch', async () => {
  render(<FormField label="Weekly report">{(field) => <Switch {...field} />}</FormField>);
  await userEvent.click(screen.getByText('Weekly report'));
  expect(screen.getByRole('switch', { name: 'Weekly report' })).toBeChecked();
});
