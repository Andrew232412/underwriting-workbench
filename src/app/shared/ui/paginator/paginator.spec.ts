import { inputBinding, outputBinding } from '@angular/core';
import { render, screen } from '@testing-library/angular/zoneless';
import userEvent from '@testing-library/user-event';
import { Paginator, pageItems } from './paginator';

describe('pageItems', () => {
  it.each([
    [1, 5, [1, 2, 3, 4, 5]],
    [1, 12, [1, 2, 'gap', 12]],
    [6, 12, [1, 'gap', 5, 6, 7, 'gap', 12]],
    [12, 12, [1, 'gap', 11, 12]],
  ] as const)('page %i of %i', (current, total, expected) => {
    expect(pageItems(current, total)).toEqual(expected);
  });
});

describe('Paginator', () => {
  it('shows the range, marks the current page and emits page changes', async () => {
    const pageChange = vi.fn();
    await render(Paginator, {
      bindings: [
        inputBinding('page', () => 2),
        inputBinding('pageSize', () => 10),
        inputBinding('total', () => 40),
        outputBinding('pageChange', pageChange),
      ],
    });

    expect(screen.getByText('11–20 of 40')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(pageChange).toHaveBeenCalledWith(3);
  });
});
