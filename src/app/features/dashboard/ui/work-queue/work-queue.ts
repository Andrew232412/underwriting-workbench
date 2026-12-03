import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Tab, TabList, TabPanel, Tabs } from '@angular/aria/tabs';
import { RouterLink } from '@angular/router';
import { Avatar } from '../../../../shared/ui/avatar/avatar';
import { StateMessage } from '../../../../shared/ui/state-message/state-message';
import type {
  WorkItem,
  WorkItemStatus,
  WorkQueueCounts,
  WorkQueueName,
} from '../../data-access/models';
import { WORK_QUEUES, parseQueue } from '../../data-access/work-queue.store';
import { Icon } from '../../../../shared/ui/icon/icon';

const STATUS_DOT: Readonly<Record<WorkItemStatus, string>> = {
  New: 'status-dot--info',
  'Pending Review': 'status-dot--warning',
  Completed: 'status-dot--success',
};

@Component({
  selector: 'app-work-queue',
  imports: [
    Icon,
    Avatar,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    DatePipe,
    RouterLink,
    StateMessage,
    Tab,
    TabList,
    TabPanel,
    Tabs,
  ],
  templateUrl: './work-queue.html',
  styleUrl: './work-queue.scss',
})
export class WorkQueue {
  readonly queue = input.required<WorkQueueName>();
  readonly items = input.required<readonly WorkItem[]>();
  readonly counts = input.required<WorkQueueCounts | null>();
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly currentUser = input<string | null>(null);
  readonly canUpdate = input(false);

  readonly queueChange = output<WorkQueueName>();
  readonly retry = output();
  readonly complete = output<WorkItem>();

  protected readonly queues = WORK_QUEUES;
  protected readonly statusDot = STATUS_DOT;
  protected readonly skeletonRows = [1, 2, 3, 4, 5];

  protected onTabChange(value: string | undefined): void {
    const queue = parseQueue(value);
    if (queue !== this.queue()) this.queueChange.emit(queue);
  }

  protected originatorLabel(item: WorkItem): string {
    return item.originator === this.currentUser() ? 'Me' : item.originator;
  }
}
