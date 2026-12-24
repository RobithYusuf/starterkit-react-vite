import { Refine } from '@refinedev/core';
import routerProvider from '@refinedev/react-router';
import { QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, expect, test, vi } from 'vitest';
import { RESOURCES } from '@/config/resources';
import { useSiteSettings } from '@/hooks/use-site-settings';
import { readDemoDb, updateDemoDb } from '@/lib/demo-db';
import { accessControlProvider } from '@/providers/access-control-provider';
import { demoAuthProvider } from '@/providers/auth/demo';
import { setDemoSession } from '@/providers/auth/demo-session';
import { demoDataProvider } from '@/providers/data/demo';
import SettingsPage from '.';

/** Stands in for the header and the sidebar, which read the public settings. */
function Shell() {
  const { site_name, accent } = useSiteSettings();
  const { search } = useLocation();
  return (
    <output data-testid="shell">
      {site_name} | {accent} | {search}
    </output>
  );
}

function renderSettings(path = '/settings') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Refine
        authProvider={demoAuthProvider}
        dataProvider={demoDataProvider}
        accessControlProvider={accessControlProvider}
        routerProvider={routerProvider}
        resources={RESOURCES}
        options={{
          disableTelemetry: true,
          reactQuery: {
            clientConfig: new QueryClient({ defaultOptions: { queries: { retry: false } } }),
          },
        }}
      >
        <Shell />
        <SettingsPage />
      </Refine>
    </MemoryRouter>,
  );
}

async function findPanel(name: string) {
  const panel = await screen.findByRole('tabpanel', { name });
  await within(panel).findByRole('group', { name });
  return within(panel);
}

beforeEach(() => setDemoSession(1));

test('saving the general tab stores only its fields and updates the shell', async () => {
  const update = vi.spyOn(demoDataProvider, 'update');
  renderSettings();
  const panel = await findPanel('General');
  const save = panel.getByRole('button', { name: 'Save changes' });
  expect(save).toBeDisabled();

  const name = panel.getByLabelText(/Site name/);
  await userEvent.clear(name);
  await userEvent.type(name, 'Acme');
  await userEvent.click(save);

  await waitFor(() => expect(screen.getByTestId('shell')).toHaveTextContent('Acme | sky'));
  expect(readDemoDb().settings.general).toMatchObject({ site_name: 'Acme', accent: 'sky' });
  expect(Object.keys(update.mock.calls[0][0].variables as object).sort()).toEqual([
    'contact_email',
    'contact_phone',
    'site_description',
    'site_name',
  ]);
  expect(save).toBeDisabled();
});

test('the accent color is a radio group that updates the shell', async () => {
  renderSettings('/settings?tab=appearance');
  const panel = await findPanel('Appearance');
  const colors = within(panel.getByRole('radiogroup', { name: 'Accent color' }));
  expect(colors.getByRole('radio', { name: 'Sky' })).toBeChecked();
  await userEvent.click(colors.getByRole('radio', { name: 'Rose' }));
  await userEvent.click(panel.getByRole('button', { name: 'Save changes' }));

  await waitFor(() => expect(screen.getByTestId('shell')).toHaveTextContent('Admin Panel | rose'));
});

test('tabs follow the URL and keep unsaved edits', async () => {
  renderSettings('/settings?tab=nonsense');
  const general = await findPanel('General');
  await userEvent.type(general.getByLabelText('Contact phone'), '123');

  await userEvent.click(screen.getByRole('tab', { name: 'Notifications' }));
  expect(screen.getByTestId('shell')).toHaveTextContent('?tab=notifications');
  const notifications = await findPanel('Notifications');
  await userEvent.click(notifications.getByRole('switch', { name: 'Weekly report' }));
  await userEvent.click(notifications.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => expect(readDemoDb().settings.notifications.weekly_report).toBe(true));

  await userEvent.click(screen.getByRole('tab', { name: 'General' }));
  expect((await findPanel('General')).getByLabelText('Contact phone')).toHaveValue('123');
  expect(general.getByRole('button', { name: 'Save changes' })).toBeEnabled();
});

test('the mail password is sent once, then never stored or shown', async () => {
  const update = vi.spyOn(demoDataProvider, 'update');
  renderSettings('/settings?tab=email');
  const panel = await findPanel('Email');
  const password = panel.getByLabelText('Password');
  const save = panel.getByRole('button', { name: 'Save changes' });
  expect(password).toHaveAccessibleDescription('No password is saved yet.');

  await userEvent.type(panel.getByLabelText(/Host/), 'smtp.example.com');
  await userEvent.type(password, 'hunter2-secret');
  await userEvent.click(save);

  await waitFor(() =>
    expect(password).toHaveAccessibleDescription(/^A password is saved\./),
  );
  expect(update.mock.calls[0][0].variables).toMatchObject({ password: 'hunter2-secret' });
  expect(password).toHaveValue('');
  expect(save).toBeDisabled();
  expect(JSON.stringify(localStorage)).not.toContain('hunter2-secret');

  await userEvent.type(panel.getByLabelText('Username'), 'mailer');
  await userEvent.click(save);
  await waitFor(() => expect(readDemoDb().settings.mail.username).toBe('mailer'));
  expect(update.mock.calls[1][0].variables).not.toHaveProperty('password');
  expect(readDemoDb().settings.mail.has_password).toBe(true);
});

test.each(['0', '65536', '2.5', ''])('port "%s" is refused', async (port) => {
  const update = vi.spyOn(demoDataProvider, 'update');
  renderSettings('/settings?tab=email');
  const panel = await findPanel('Email');
  await userEvent.type(panel.getByLabelText(/Host/), 'smtp.example.com');
  const input = panel.getByLabelText(/Port/);
  await userEvent.clear(input);
  if (port) await userEvent.type(input, port);
  await userEvent.click(panel.getByRole('button', { name: 'Save changes' }));

  expect(await panel.findByText('Enter a port from 1 to 65535.')).toBeInTheDocument();
  expect(update).not.toHaveBeenCalled();
});

test('server-side field errors appear next to the field', async () => {
  vi.spyOn(demoDataProvider, 'update').mockRejectedValueOnce({
    statusCode: 422,
    message: 'Please check the form.',
    errors: { site_name: ['This name is taken.'] },
  });
  renderSettings();
  const panel = await findPanel('General');
  const name = panel.getByLabelText(/Site name/);
  await userEvent.type(name, '!');
  await userEvent.click(panel.getByRole('button', { name: 'Save changes' }));

  await waitFor(() => expect(name).toHaveAccessibleDescription(/This name is taken\./));
  expect(name).toHaveValue('Admin Panel!');
});

test('without settings.update everything is disabled and nothing can be saved', async () => {
  updateDemoDb((db) => {
    db.roles.find((role) => role.name === 'editor')?.permissions.push('settings.view');
  });
  setDemoSession(3);
  renderSettings();
  await findPanel('General');

  for (const name of ['General', 'Appearance', 'Email', 'Notifications']) {
    await userEvent.click(screen.getByRole('tab', { name }));
    const panel = await findPanel(name);
    const controls = ['textbox', 'spinbutton', 'radio', 'switch', 'combobox', 'button'].flatMap(
      (role) => panel.queryAllByRole(role),
    );
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) expect(control).toBeDisabled();
    expect(panel.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  }
});

test('a group that fails to load can be retried', async () => {
  let isDown = true;
  const { getOne } = demoDataProvider;
  vi.spyOn(demoDataProvider, 'getOne').mockImplementation((params) =>
    isDown ? Promise.reject({ statusCode: 500, message: 'Down' }) : getOne(params),
  );
  renderSettings();
  const panel = within(await screen.findByRole('tabpanel', { name: 'General' }));
  expect(await panel.findByRole('alert')).toHaveTextContent('Down');
  isDown = false;
  await userEvent.click(panel.getByRole('button', { name: 'Try again' }));
  expect(await panel.findByLabelText(/Site name/)).toHaveValue('Admin Panel');
});

test('saves settings that the server returned as null', async () => {
  updateDemoDb((db) => {
    Object.assign(db.settings.general, { site_logo: null, contact_email: null, contact_phone: null });
  });
  renderSettings();
  const panel = await findPanel('General');
  await userEvent.type(panel.getByLabelText(/Site name/), '!');
  await userEvent.click(panel.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => expect(readDemoDb().settings.general.site_name).toMatch(/!$/));
});
