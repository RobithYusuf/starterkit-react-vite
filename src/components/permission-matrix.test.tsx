import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { PermissionMatrix } from './permission-matrix';

function setup(initial: string[], disabled = false) {
  const onChange = vi.fn<(value: string[]) => void>();
  function Harness() {
    const [value, setValue] = useState(initial);
    return (
      <PermissionMatrix
        value={value}
        disabled={disabled}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  }
  render(<Harness />);
  return { onChange, user: userEvent.setup() };
}

const box = (name: string) => screen.getByRole('checkbox', { name });

describe('PermissionMatrix', () => {
  it.each(['create', 'update', 'delete'])('selects view together with %s', async (action) => {
    const { user, onChange } = setup([]);
    await user.click(box(`Users: ${action}`));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['users.view', `users.${action}`]);
  });

  it('clears the rest of the resource with view', async () => {
    const { user, onChange } = setup(['dashboard.view', 'users.view', 'users.delete']);
    await user.click(box('Users: view'));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['dashboard.view']);
  });

  it('selects and clears a whole resource', async () => {
    const { user, onChange } = setup(['settings.view']);
    expect(box('Settings: all permissions')).toBePartiallyChecked();
    await user.click(box('Settings: all permissions'));
    expect(onChange).toHaveBeenLastCalledWith(['settings.view', 'settings.update']);
    await user.click(box('Settings: all permissions'));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('keeps permissions it does not know', async () => {
    const { user, onChange } = setup(['reports.view', 'users.view']);
    await user.click(box('Users: view'));
    expect(onChange).toHaveBeenLastCalledWith(['reports.view']);
    expect(screen.getByText(/reports\.view/)).toBeInTheDocument();
  });

  it('can be disabled', () => {
    setup([], true);
    for (const checkbox of screen.getAllByRole('checkbox')) expect(checkbox).toBeDisabled();
  });

  it('shows a wildcard as everything, locked', () => {
    setup(['*']);
    expect(box('Roles: delete')).toBeChecked();
    expect(box('Roles: delete')).toBeDisabled();
  });
});
