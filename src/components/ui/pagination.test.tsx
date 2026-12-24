import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Pagination } from './pagination';

const pageNames = () =>
  screen.getAllByRole('button', { name: /^Page \d+$/ }).map((button) => button.textContent);

test.each([
  [1, ['1', '2', '3', '4', '5']],
  [5, ['3', '4', '5', '6', '7']],
  [10, ['6', '7', '8', '9', '10']],
])('shows a window around page %i', (current, expected) => {
  render(<Pagination current={current} pageCount={10} total={95} pageSize={10} onPageChange={vi.fn()} />);
  expect(pageNames()).toEqual(expected);
  expect(screen.getByRole('button', { name: `Page ${current}` })).toHaveAttribute('aria-current', 'page');
});

test('moves between pages and stops at the ends', async () => {
  const onPageChange = vi.fn();
  render(<Pagination current={3} pageCount={3} total={25} pageSize={10} onPageChange={onPageChange} />);
  expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
  expect(screen.getByText('Showing 21 to 25 of 25 results')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));
  expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
});

test('clamps a page that no longer exists', () => {
  render(<Pagination current={4} pageCount={3} total={30} pageSize={10} onPageChange={vi.fn()} />);
  expect(screen.getByText('Showing 21 to 30 of 30 results')).toBeInTheDocument();
});

test('renders nothing for a single page or no results', () => {
  const { container, rerender } = render(
    <Pagination current={1} pageCount={1} total={5} pageSize={10} onPageChange={vi.fn()} />,
  );
  expect(container).toBeEmptyDOMElement();
  rerender(<Pagination current={1} pageCount={0} total={0} pageSize={10} onPageChange={vi.fn()} />);
  expect(container).toBeEmptyDOMElement();
});

test('changes the page size, also when everything fits on one page', async () => {
  const user = userEvent.setup();
  const onPageSizeChange = vi.fn();
  render(
    <Pagination
      current={1}
      pageCount={1}
      total={5}
      pageSize={7}
      onPageChange={vi.fn()}
      pageSizeOptions={[10, 25]}
      onPageSizeChange={onPageSizeChange}
    />,
  );
  const select = screen.getByRole('combobox', { name: 'Rows per page' });
  expect(select).toHaveTextContent('7');
  await user.click(select);
  await user.click(screen.getByRole('option', { name: '25' }));
  expect(onPageSizeChange).toHaveBeenCalledExactlyOnceWith(25);
});
