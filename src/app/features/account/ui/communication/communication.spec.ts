import { inputBinding } from '@angular/core';
import { render, screen } from '@testing-library/angular/zoneless';
import type { Group, MessageFilter } from '../../data-access/account.store';
import type { Message } from '../../data-access/models';
import { Communication } from './communication';

const message: Message = {
  id: 1,
  subject: 'Policy Renewal - Auto Insurance',
  from: 'Michael Roberts',
  sentAt: '2025-04-05',
  body: 'Hello Arthur',
  status: 'new',
  attachmentCount: 0,
};

async function renderMessages(groups: readonly Group<Message>[], group: MessageFilter['group']) {
  await render(Communication, {
    bindings: [
      inputBinding('groups', () => groups),
      inputBinding('count', () => 1),
      inputBinding('filter', () => ({ q: '', status: null, group })),
      inputBinding('status', () => 'success' as const),
    ],
  });
}

// The section heading is an h2 on the page, so headings inside must not skip a level.
describe('Communication heading levels', () => {
  it('renders message subjects as h3 when messages are not grouped', async () => {
    await renderMessages([{ key: '', items: [message] }], null);

    expect(screen.getByRole('heading', { level: 3, name: /Policy Renewal/ })).toBeInTheDocument();
  });

  it('renders message subjects as h4 under an h3 group title', async () => {
    await renderMessages([{ key: 'new', items: [message] }], 'status');

    expect(screen.getByRole('heading', { level: 3, name: /^New/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: /Policy Renewal/ })).toBeInTheDocument();
  });
});
