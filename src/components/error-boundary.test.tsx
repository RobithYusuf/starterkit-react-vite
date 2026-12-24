import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { ErrorBoundary } from './error-boundary';

let failure: Error | null;

function Page() {
  if (failure) throw failure;
  return <p>Page content</p>;
}

beforeEach(() => {
  // React logs every caught error.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

test('shows a friendly message and recovers with "Try again"', async () => {
  failure = new Error('boom');
  render(<ErrorBoundary><Page /></ErrorBoundary>);
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
  expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument();

  failure = null;
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByText('Page content')).toBeInTheDocument();
});

test.each([
  [true, 'visible'],
  [false, 'hidden'],
])('with DEV=%s technical details are %s', (isDev) => {
  vi.stubEnv('DEV', isDev);
  failure = new Error('secret stack detail');
  render(<ErrorBoundary><Page /></ErrorBoundary>);
  expect(screen.queryAllByText('secret stack detail')).toHaveLength(isDev ? 1 : 0);
});

test.each([
  'Failed to fetch dynamically imported module: https://example.com/assets/list-abc.js',
  'error loading dynamically imported module: https://example.com/assets/list-abc.js',
  'Importing a module script failed.',
  'Unable to preload CSS for /assets/list-abc.css',
])('only offers a reload for a missing chunk: %s', (message) => {
  failure = new TypeError(message);
  render(<ErrorBoundary><Page /></ErrorBoundary>);
  expect(screen.getByRole('alert')).toHaveTextContent('A new version may have been released');
  expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
});
