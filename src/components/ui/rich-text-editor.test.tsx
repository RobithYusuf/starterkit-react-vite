import { useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, expect, test, vi } from 'vitest';
import type { Editor } from '@tiptap/react';
import { FormField } from './form-field';
import { RichTextEditor } from './rich-text-editor';

// ProseMirror measures text to scroll, which jsdom cannot do.
beforeAll(() => {
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

function setup(initial: string) {
  const onChange = vi.fn();
  function Host() {
    const [value, setValue] = useState(initial);
    return (
      <>
        <FormField label="Bio" hint="Short" error="Too short" required>
          {(field) => (
            <RichTextEditor
              {...field}
              value={value}
              placeholder="Write something"
              onChange={(next) => {
                onChange(next);
                setValue(next);
              }}
            />
          )}
        </FormField>
        <button onClick={() => setValue('<p>Reset</p>')}>Reset</button>
      </>
    );
  }
  render(<Host />);
  const textbox = screen.getByRole('textbox', { name: /Bio/ });
  const { editor } = textbox as unknown as { editor: Editor };
  return { onChange, textbox, editor, user: userEvent.setup() };
}

test('works inside a FormField and shows the placeholder', () => {
  const { textbox, onChange } = setup('');
  expect(textbox).toHaveAccessibleDescription('Short Too short');
  expect(textbox).toBeInvalid();
  expect(textbox).toBeRequired();
  expect(textbox.querySelector('p')).toHaveAttribute('data-placeholder', 'Write something');
  expect(onChange).not.toHaveBeenCalled();
});

test('keeps the caret while editing and reports an empty document as an empty string', () => {
  const { editor, onChange } = setup('<p>Hello</p>');
  act(() => void editor.chain().setTextSelection(3).insertContent('y').run());
  expect(onChange).toHaveBeenLastCalledWith('<p>Heyllo</p>');
  expect(editor.state.selection.from).toBe(4);
  act(() => void editor.commands.clearContent(true));
  expect(onChange).toHaveBeenLastCalledWith('');
});

test('follows an outside change without reporting it back', async () => {
  const { textbox, onChange, user } = setup('<p>Hello</p>');
  await user.click(screen.getByRole('button', { name: 'Reset' }));
  expect(textbox).toHaveTextContent('Reset');
  expect(onChange).not.toHaveBeenCalled();
});

test('the toolbar follows the selection', () => {
  const { editor } = setup('<p>a<strong>bc</strong></p>');
  const bold = screen.getByRole('button', { name: 'Bold' });
  act(() => void editor.commands.setTextSelection(1));
  expect(bold).toHaveAttribute('aria-pressed', 'false');
  act(() => void editor.commands.setTextSelection(3));
  expect(bold).toHaveAttribute('aria-pressed', 'true');
});

test('adds a link to the selection, but refuses unsafe ones', async () => {
  const { editor, onChange, user } = setup('<p>Hello</p>');
  act(() => void editor.commands.selectAll());
  await user.click(screen.getByRole('button', { name: 'Link' }));
  const url = screen.getByRole('textbox', { name: 'URL' });
  await user.type(url, 'javascript:alert(1){Enter}');
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();

  await user.clear(url);
  await user.type(url, 'example.com{Enter}');
  await waitFor(() =>
    expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining('href="https://example.com"')),
  );
  expect(screen.queryByRole('textbox', { name: 'URL' })).not.toBeInTheDocument();
});
