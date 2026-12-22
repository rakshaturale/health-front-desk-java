import { type Page } from '@playwright/test';

export type PatientForm = {
  fullName: string;
  phoneNumber: string;
  age: string;
  department: string;
  visitReason: string;
  priority?: 'NORMAL' | 'URGENT' | 'EMERGENCY';
  checkInNow?: boolean;
};

export class CheckInPage {
  constructor(private readonly page: Page) {}

  async fill(form: PatientForm) {
    await this.page.getByTestId('patient-fullname').fill(form.fullName);
    await this.page.getByTestId('patient-phone').fill(form.phoneNumber);
    await this.page.getByTestId('patient-age').fill(form.age);
    await this.page.getByTestId('patient-department').selectOption(form.department);
    await this.page.getByTestId('patient-reason').fill(form.visitReason);
    const priority = form.priority ?? 'NORMAL';
    await this.page.getByTestId(`priority-${priority.toLowerCase()}`).check();
    const checkInNow = this.page.getByTestId('checkin-now');
    if (form.checkInNow === false) {
      await checkInNow.uncheck();
    } else {
      await checkInNow.check();
    }
  }

  async submit() {
    await this.page.getByTestId('checkin-submit').click();
  }
}
