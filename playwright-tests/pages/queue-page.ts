import { type Page } from '@playwright/test';

export class QueuePage {
  constructor(private readonly page: Page) {}

  async filterBy(status: 'ALL' | 'WAITING' | 'CALLED' | 'COMPLETED') {
    await this.page.getByTestId('queue-filter').selectOption(status);
  }

  async callNext() {
    await this.page.getByTestId('call-next').click();
  }

  async complete(id: string) {
    await this.page.getByTestId(`queue-complete-${id}`).click();
  }

  row(id: string) {
    return this.page.getByTestId(`queue-row-${id}`);
  }

  status(id: string) {
    return this.page.getByTestId(`queue-status-${id}`);
  }

  nowServing() {
    return this.page.getByTestId('now-serving');
  }
}
