import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { InputIDR } from './input-idr';

function setup(initial: string | number) {
  const onChange = vi.fn();
  function Host() {
    const [value, setValue] = useState(initial);
    return (
      <>
        <InputIDR
          aria-label="Price"
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
        <button onClick={() => setValue(2500000)}>Load</button>
      </>
    );
  }
  render(<Host />);
  return { onChange, user: userEvent.setup(), input: screen.getByRole<HTMLInputElement>('textbox') };
}

test('formats while typing and emits a number', async () => {
  const { input, onChange, user } = setup('');
  expect(input).toHaveValue('');
  await user.type(input, '1500000');
  expect(input).toHaveValue('1.500.000');
  expect(onChange).toHaveBeenLastCalledWith(1500000);
});

test.each([
  [0, '0'],
  ['', ''],
  [NaN, ''],
  ['10.000', '10.000'],
  ['10000.00', '10.000'],
  [10000.4, '10.000'],
])('shows the value %j as "%s"', (value, expected) => {
  expect(setup(value).input).toHaveValue(expected);
});

test('can be emptied, and shows the stored zero after leaving', async () => {
  const { input, onChange, user } = setup(5000);
  await user.clear(input);
  expect(input).toHaveValue('');
  expect(onChange).toHaveBeenLastCalledWith(0);
  await user.tab();
  expect(input).toHaveValue('0');
});

test('keeps the caret in place while editing in the middle', async () => {
  const { input, user } = setup(1234567);
  // 1.2|34.567
  await user.type(input, '9', { initialSelectionStart: 3, initialSelectionEnd: 3 });
  expect(input).toHaveValue('12.934.567');
  expect(input.selectionStart).toBe(4);
  await user.keyboard('8');
  expect(input).toHaveValue('129.834.567');
});

test('backspace on a separator removes the digit in front of it', async () => {
  const { input, user } = setup(1234567);
  // 1.234.|567
  await user.type(input, '{Backspace}', { initialSelectionStart: 6, initialSelectionEnd: 6 });
  expect(input).toHaveValue('123.567');
  expect(input.selectionStart).toBe(4);
});

test.each([
  ['Rp 10.000', 10000],
  ['10.000,50', 10000],
  ['10,000.00', 10000],
  ['25000', 25000],
])('pastes "%s"', async (text, expected) => {
  const { input, onChange, user } = setup('');
  await user.click(input);
  await user.paste(text);
  expect(onChange).toHaveBeenCalledExactlyOnceWith(expected);
});

test('ignores pasted text without digits', async () => {
  const { input, onChange, user } = setup(5000);
  await user.click(input);
  await user.paste('hello');
  expect(input).toHaveValue('5.000');
  expect(onChange).not.toHaveBeenCalled();
});

test('follows a value that changes from outside', async () => {
  const { input, user } = setup(5000);
  await user.clear(input);
  await user.click(screen.getByRole('button', { name: 'Load' }));
  expect(input).toHaveValue('2.500.000');
});
