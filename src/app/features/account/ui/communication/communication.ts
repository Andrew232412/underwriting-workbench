import { CdkMenu, CdkMenuGroup, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, input, output, signal } from '@angular/core';
import { Icon } from '../../../../shared/ui/icon/icon';
import { ReplyForm } from '../../forms/reply-form';
import { StateMessage } from '../../../../shared/ui/state-message/state-message';
import type { Group, MessageFilter } from '../../data-access/account.store';
import type { Message, MessageStatus } from '../../data-access/models';

const STATUS_OPTIONS: readonly { value: MessageStatus | null; label: string }[] = [
  { value: null, label: 'All messages' },
  { value: 'new', label: 'New' },
  { value: 'read', label: 'Read' },
  { value: 'responded', label: 'Responded' },
];

const GROUP_OPTIONS: readonly { value: MessageFilter['group']; label: string }[] = [
  { value: null, label: 'No grouping' },
  { value: 'status', label: 'Status' },
  { value: 'from', label: 'Sender' },
];

@Component({
  selector: 'app-communication',
  imports: [
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItemRadio,
    CdkMenuTrigger,
    DatePipe,
    Icon,
    NgTemplateOutlet,
    ReplyForm,
    StateMessage,
  ],
  templateUrl: './communication.html',
  styleUrl: './communication.scss',
})
export class Communication {
  readonly groups = input.required<readonly Group<Message>[]>();
  readonly count = input.required<number>();
  readonly filter = input.required<MessageFilter>();
  readonly status = input.required<'loading' | 'success' | 'error'>();
  readonly canReply = input(false);

  readonly filterChange = output<Partial<MessageFilter>>();
  readonly retry = output();

  /** The message whose reply form is open (one at a time). */
  protected readonly replyingTo = signal<number | null>(null);
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly groupOptions = GROUP_OPTIONS;

  protected onSearch(event: Event): void {
    this.filterChange.emit({ q: (event.target as HTMLInputElement).value });
  }

  protected groupTitle(key: string): string {
    return STATUS_OPTIONS.find((o) => o.value === key)?.label ?? key;
  }
}
