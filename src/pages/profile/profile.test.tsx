import { Refine, useGetIdentity } from '@refinedev/core';
import routerProvider from '@refinedev/react-router';
import { QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, test, vi } from 'vitest';
import { RESOURCES } from '@/config/resources';
import { readDemoDb } from '@/lib/demo-db';
import { demoAuthProvider } from '@/providers/auth/demo';
import { setDemoSession } from '@/providers/auth/demo-session';
import { demoDataProvider } from '@/providers/data/demo';
import type { Identity } from '@/types';
import ProfilePage from '.';

function HeaderName() {
  const { data } = useGetIdentity<Identity>();
  return <output>{data?.name}</output>;
}

function renderProfile(path = '/profile') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Refine
        authProvider={demoAuthProvider}
        dataProvider={demoDataProvider}
        routerProvider={routerProvider}
        resources={RESOURCES}
        options={{
          disableTelemetry: true,
          reactQuery: {
            clientConfig: new QueryClient({ defaultOptions: { queries: { retry: false } } }),
          },
        }}
      >
        <HeaderName />
        <ProfilePage />
      </Refine>
    </MemoryRouter>,
  );
}

async function fillPasswords(current: string, next: string, confirmation: string) {
  await userEvent.type(screen.getByLabelText(/^Current password/), current);
  await userEvent.type(screen.getByLabelText(/^New password/), next);
  await userEvent.type(screen.getByLabelText(/^Confirm new password/), confirmation);
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
}

// The plain "user" role: editing yourself needs no permission on users.
beforeEach(() => setDemoSession(4));

test('saves the own name and phone and updates the header', async () => {
  const update = vi.spyOn(demoDataProvider, 'update');
  renderProfile();
  const name = await screen.findByLabelText(/^Name/);
  const save = screen.getByRole('button', { name: 'Save profile' });
  expect(save).toBeDisabled();
  expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');
  expect(screen.getByLabelText('Role')).toHaveAttribute('readonly');

  await userEvent.clear(name);
  await userEvent.type(name, 'New Name');
  await userEvent.clear(screen.getByLabelText('Phone'));
  await userEvent.click(save);

  await waitFor(() =>
    expect(screen.getByText('New Name', { selector: 'output' })).toBeInTheDocument(),
  );
  expect(update.mock.calls[0][0]).toMatchObject({
    resource: 'users',
    id: 4,
    variables: { name: 'New Name', phone: null, avatar_url: null },
  });
  expect(readDemoDb().users.find((user) => user.id === 4)).toMatchObject({
    name: 'New Name',
    phone: null,
    role: 'user',
  });
  expect(save).toBeDisabled();
});

test('checks the new password before sending it', async () => {
  const updatePassword = vi.spyOn(demoAuthProvider, 'updatePassword');
  renderProfile();
  await fillPasswords('password', 'short', 'different');
  expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument();
  expect(screen.getByText('The passwords do not match.')).toBeInTheDocument();

  const input = screen.getByLabelText(/^New password/);
  await userEvent.clear(input);
  await userEvent.type(input, 'x'.repeat(73));
  expect(await screen.findByText('Use at most 72 characters.')).toBeInTheDocument();
  expect(updatePassword).not.toHaveBeenCalled();
});

test('the query string cannot replace a password field', async () => {
  const updatePassword = vi.spyOn(demoAuthProvider, 'updatePassword');
  renderProfile('/profile?password=attacker1&current_password=x&password_confirmation=attacker1');
  await fillPasswords('password', 'long-enough', 'long-enough');

  await waitFor(() => expect(screen.getByLabelText(/^New password/)).toHaveValue(''));
  expect(updatePassword).toHaveBeenCalledWith(
    expect.objectContaining({
      current_password: 'password',
      password: 'long-enough',
      password_confirmation: 'long-enough',
    }),
  );
});

test('a refused password keeps the form and shows the field error', async () => {
  vi.spyOn(demoAuthProvider, 'updatePassword').mockResolvedValue({
    success: false,
    error: {
      name: 'Password not changed',
      message: 'Please check the form.',
      statusCode: 422,
      errors: { current_password: ['The current password is incorrect.'] },
    },
  });
  renderProfile();
  await fillPasswords('wrong', 'long-enough', 'long-enough');
  expect(await screen.findByText('The current password is incorrect.')).toBeInTheDocument();
  expect(screen.getByLabelText(/^New password/)).toHaveValue('long-enough');
});

test('resetting the demo data asks first', async () => {
  renderProfile();
  await userEvent.click(screen.getByRole('button', { name: 'Reset demo data' }));
  expect(await screen.findByRole('dialog', { name: 'Reset demo data?' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
