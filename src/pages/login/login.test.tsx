import { Authenticated, Refine } from '@refinedev/core';
import routerProvider from '@refinedev/react-router';
import { QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router';
import { beforeEach, expect, test, vi } from 'vitest';
import { demoAuthProvider } from '@/providers/auth/demo';
import { demoDataProvider } from '@/providers/data/demo';
import { notificationProvider } from '@/providers/notification-provider';
import { useToastStore } from '@/stores';
import { LoginPage } from '.';

const config = vi.hoisted(() => ({ isDemoAuth: true }));
vi.mock('@/config/env', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/config/env')>()),
  get isDemoAuth() {
    return config.isDemoAuth;
  },
}));

beforeEach(() => {
  config.isDemoAuth = true;
  useToastStore.setState({ toasts: [] });
});

/** Same guard as in App.tsx: it unmounts the page while the session is checked. */
function renderLogin() {
  const login = vi.spyOn(demoAuthProvider, 'login');
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Refine
        authProvider={demoAuthProvider}
        dataProvider={demoDataProvider}
        notificationProvider={notificationProvider}
        routerProvider={routerProvider}
        options={{
          disableTelemetry: true,
          reactQuery: { clientConfig: new QueryClient() },
        }}
      >
        <Routes>
          <Route
            path="/login"
            element={
              <Authenticated key="login" fallback={<LoginPage />}>
                <Navigate to="/" replace />
              </Authenticated>
            }
          />
          <Route path="/" element="Home page" />
        </Routes>
      </Refine>
    </MemoryRouter>,
  );
  return { login, user: userEvent.setup() };
}

const emailField = () => screen.findByRole('textbox', { name: /email/i });
const passwordField = () => screen.getByLabelText(/^password/i);
const submit = () => screen.getByRole('button', { name: 'Sign in' });

test('starts empty and validates before sending anything', async () => {
  const { login, user } = renderLogin();
  expect(await emailField()).toHaveValue('');
  expect(passwordField()).toHaveValue('');

  await user.click(submit());

  expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
  expect(screen.getByText('Enter your password.')).toBeInTheDocument();
  expect(await emailField()).toBeInvalid();
  expect(login).not.toHaveBeenCalled();
});

test('announces a failed sign-in once and keeps it after the session check', async () => {
  // As slow as a real backend. An instant check finishes before React renders.
  vi.spyOn(demoAuthProvider, 'check').mockImplementation(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return { authenticated: false };
  });
  const { user } = renderLogin();
  await user.type(await emailField(), 'admin@example.com');
  await user.type(passwordField(), 'wrong');
  await user.click(submit());

  // An empty password field means the page was mounted again after the check.
  await waitFor(() => expect(passwordField()).toHaveValue(''));
  expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
  expect(await emailField()).toHaveValue('admin@example.com');
  expect(passwordField()).toHaveFocus();
  expect(useToastStore.getState().toasts).toEqual([]);
});

test('a demo account button fills the form, and signing in opens the app', async () => {
  const { login, user } = renderLogin();
  await user.click(await screen.findByRole('button', { name: /editor@example\.com/ }));

  expect(await emailField()).toHaveValue('editor@example.com');
  expect(passwordField()).toHaveValue('password');
  expect(login).not.toHaveBeenCalled();

  await user.click(submit());
  expect(await screen.findByText('Home page')).toBeInTheDocument();
});

test('shows no demo accounts outside demo mode', async () => {
  config.isDemoAuth = false;
  renderLogin();
  await emailField();
  expect(screen.queryByText(/demo/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/@example\.com/)).not.toBeInTheDocument();
});
