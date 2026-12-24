import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { IconPicker } from './icon-picker';
import { getIcon, ICONS } from './icons';

test('picks an icon with the keyboard only', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<IconPicker value="" onChange={onChange} />);
  await user.tab();
  await user.keyboard('{Enter}');
  await user.keyboard('rocket{Enter}');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('Rocket');
});

test('does not offer names outside the map', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<IconPicker value="" onChange={onChange} />);
  await user.click(screen.getByRole('combobox', { name: 'Choose an icon' }));
  await user.keyboard('qqqq{Enter}');
  expect(screen.getByText('No icons found.')).toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
});

test('looks up stored names safely', () => {
  expect(getIcon('Home')).toBe(ICONS.Home);
  expect(getIcon('constructor')).toBeUndefined();
  expect(getIcon('')).toBeUndefined();
  expect(Object.values(ICONS).every(Boolean)).toBe(true);
});
