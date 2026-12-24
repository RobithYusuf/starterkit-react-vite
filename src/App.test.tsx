import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 60_000 });

const LONG = { timeout: 15_000 };

it('returns to the requested page after signing in and protects unsaved input', async () => {
  // The app creates its router on import, so the address has to be set first.
  window.history.replaceState(null, '', '/users/create');
  const { default: App } = await import('./App');
  const user = userEvent.setup();
  render(<App />);

  // Not signed in: the login page remembers where to go.
  await user.click(await screen.findByRole('button', { name: /^Super admin/ }, LONG));
  expect(window.location.search).toBe('?next=%2Fusers%2Fcreate');
  expect(document.title).toBe('Sign in · Admin Panel');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  const name = await screen.findByRole('textbox', { name: /^Name/ }, LONG);
  expect(window.location.pathname).toBe('/users/create');
  expect(document.title).toBe('Users · Admin Panel');

  // Leaving by link: "Keep editing" stays on the page with the input intact.
  await user.type(name, 'Half finished');
  const roles = screen.getByRole('link', { name: 'Roles' });
  await user.click(roles);
  await user.click(await screen.findByRole('button', { name: 'Keep editing' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(window.location.pathname).toBe('/users/create');
  expect(name).toHaveValue('Half finished');
  expect(roles).toHaveFocus();

  await user.click(roles);
  await user.click(await screen.findByRole('button', { name: 'Discard changes' }));
  expect(await screen.findByRole('heading', { name: 'Roles' }, LONG)).toBeInTheDocument();
  expect(window.location.pathname).toBe('/roles');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  // Leaving with the back button of the browser asks as well.
  await user.click(await screen.findByRole('link', { name: 'Add role' }));
  await user.type(await screen.findByRole('textbox', { name: /^Name/ }, LONG), 'auditor');
  act(() => window.history.back());
  await user.click(await screen.findByRole('button', { name: 'Keep editing' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(window.location.pathname).toBe('/roles/create');

  // Saving leaves the form on its own, without a question.
  await user.click(screen.getByRole('button', { name: 'Create role' }));
  expect(await screen.findByText('auditor', undefined, LONG)).toBeInTheDocument();
  expect(window.location.pathname).toBe('/roles');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  // The palette is gone when the question closes, so the focus goes to the page.
  await user.click(screen.getByRole('link', { name: 'Add role' }));
  await user.type(await screen.findByRole('textbox', { name: /^Name/ }, LONG), 'temp');
  await user.keyboard('{Control>}k{/Control}');
  await user.type(await screen.findByRole('combobox'), 'dashboard{Enter}');
  await user.click(await screen.findByRole('button', { name: 'Keep editing' }));
  await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());

  // Signing out would lose the input too.
  const signOut = async () => {
    await user.click(screen.getByRole('button', { name: 'Admin User' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));
  };
  await signOut();
  await user.click(await screen.findByRole('button', { name: 'Keep editing' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(window.location.pathname).toBe('/roles/create');
  await signOut();
  await user.click(await screen.findByRole('button', { name: 'Discard changes' }));
  await screen.findByRole('button', { name: 'Sign in' }, LONG);
  expect(window.location.pathname).toBe('/login');
});
