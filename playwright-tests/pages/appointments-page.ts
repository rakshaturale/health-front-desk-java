import { type Page } from '@playwright/test';

export class AppointmentsPage {
  constructor(private readonly page: Page) {}

  async book(options: {
    patientId: string;
    department: string;
    doctorName: string;
    date: string;
    timeSlot: string;
    notes?: string;
  }) {
    await this.page.getByTestId('appointment-patient').selectOption(options.patientId);
    await this.page.getByTestId('appointment-department').selectOption(options.department);
    await this.page.getByTestId('appointment-doctor').selectOption(options.doctorName);
    await this.page.getByTestId('appointment-date').fill(options.date);
    await this.page.getByTestId('appointment-time').selectOption(options.timeSlot);
    if (options.notes) {
      await this.page.getByTestId('appointment-notes').fill(options.notes);
    }
    await this.page.getByTestId('appointment-submit').click();
  }

  row(id: string) {
    return this.page.getByTestId(`appointment-row-${id}`);
  }

  status(id: string) {
    return this.page.getByTestId(`appointment-status-${id}`);
  }

  async checkIn(id: string) {
    await this.page.getByTestId(`appointment-checkin-${id}`).click();
  }

  async cancel(id: string) {
    await this.page.getByTestId(`appointment-cancel-${id}`).click();
  }
}
