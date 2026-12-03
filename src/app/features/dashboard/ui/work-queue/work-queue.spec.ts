import { inputBinding, outputBinding, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular/zoneless';
import userEvent from '@testing-library/user-event';
import type { WorkItem, WorkQueueName } from '../../data-access/models';
import { WorkQueue } from './work-queue';

const items: WorkItem[] = [
  {
    id: 1,
    originator: 'Sam Masters',
    clientName: 'NAMEX Tech Solutions',
    accountId: 101,
    line: 'Cyber Liability',
    type: 'Underwriter Referral',
    status: 'New',
    createdAt: '2025-04-16',
  },
  {
    id: 2,
    originator: 'Arthur Reed',
    clientName: 'QuantumTech Industries',
    accountId: 106,
    line: 'Product Liability',
    type: 'Email',
    status: 'Completed',
    createdAt: '2025-04-20',
  },
];

async function renderQueue(queue: WorkQueueName = 'assigned') {
  const queueChange = vi.fn();
  const result = await render(WorkQueue, {
    providers: [provideRouter([])],
    bindings: [
      inputBinding('queue', signal(queue)),
      inputBinding('items', () => items),
      inputBinding('counts', () => ({ assigned: 12, 'pending-review': 8, referrals: 3 })),
      inputBinding('currentUser', () => 'Arthur Reed'),
      outputBinding('queueChange', queueChange),
    ],
  });
  return { ...result, queueChange };
}

describe('WorkQueue', () => {
  it('renders accessible tabs with counts and the rows of the selected queue', async () => {
    await renderQueue();

    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Assigned to me (12)',
      'Pending Review (8)',
      'Referrals (3)',
    ]);
    expect(screen.getByRole('tab', { name: /assigned to me/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    const panel = screen.getByRole('tabpanel', { name: /assigned to me/i });
    expect(within(panel).getByRole('link', { name: 'NAMEX Tech Solutions' })).toHaveAttribute(
      'href',
      '/accounts/101',
    );
    // The current user's own items read "Me", as in the mockup.
    expect(within(panel).getByText('Me')).toBeInTheDocument();
  });

  it('moves between tabs with the arrow keys and asks for the new queue', async () => {
    const user = userEvent.setup();
    const { queueChange } = await renderQueue();

    await user.click(screen.getByRole('tab', { name: /assigned to me/i }));
    await user.keyboard('{ArrowRight}');

    expect(queueChange).toHaveBeenCalledWith('pending-review');
  });
});
