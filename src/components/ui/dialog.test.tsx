import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { Dialog, DialogContent, DialogTitle } from './dialog';

function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Title</DialogTitle>
          <input aria-label="Search" autoFocus />
        </DialogContent>
      </Dialog>
    </>
  );
}

it('returns the focus to the element that opened it, without a trigger', async () => {
  const user = userEvent.setup();
  render(<Example />);
  const opener = screen.getByRole('button', { name: 'Open' });

  for (let round = 0; round < 2; round += 1) {
    await user.click(opener);
    expect(await screen.findByRole('textbox', { name: 'Search' })).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(opener).toHaveFocus());
  }
});
