import { test as base } from '@playwright/test';
import { AppShell } from '../pages/app-shell';
import { AppointmentsPage } from '../pages/appointments-page';
import { CheckInPage } from '../pages/check-in-page';
import { DirectoryPage } from '../pages/directory-page';
import { QueuePage } from '../pages/queue-page';

type ClinicFixtures = {
  app: AppShell;
  checkIn: CheckInPage;
  appointments: AppointmentsPage;
  queue: QueuePage;
  directory: DirectoryPage;
};

export const test = base.extend<ClinicFixtures>({
  app: async ({ page }, use) => {
    const app = new AppShell(page);
    await app.resetSampleData();
    await app.goto();
    await use(app);
  },
  checkIn: async ({ page }, use) => {
    await use(new CheckInPage(page));
  },
  appointments: async ({ page }, use) => {
    await use(new AppointmentsPage(page));
  },
  queue: async ({ page }, use) => {
    await use(new QueuePage(page));
  },
  directory: async ({ page }, use) => {
    await use(new DirectoryPage(page));
  },
});

export { expect } from '@playwright/test';
