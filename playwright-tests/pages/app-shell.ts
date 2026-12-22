import { expect, type Page } from '@playwright/test';

export class AppShell {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/');
    await expect(this.page.getByTestId('view-title')).toBeVisible();
  }

  async resetSampleData() {
    const response = await this.page.request.post('/api/reset');
    expect(response.ok()).toBeTruthy();
  }

  async openCheckIn() {
    await this.page.getByTestId('nav-checkin').click();
    await expect(this.page.getByTestId('view-checkin')).toBeVisible();
  }

  async openAppointments() {
    await this.page.getByTestId('nav-appointments').click();
    await expect(this.page.getByTestId('view-appointments')).toBeVisible();
  }

  async openQueue() {
    await this.page.getByTestId('nav-queue').click();
    await expect(this.page.getByTestId('view-queue')).toBeVisible();
  }

  async openDirectory() {
    await this.page.getByTestId('nav-directory').click();
    await expect(this.page.getByTestId('view-directory')).toBeVisible();
  }

  toast() {
    return this.page.getByTestId('toast');
  }

  toastMessage() {
    return this.page.getByTestId('toast-message');
  }
}
