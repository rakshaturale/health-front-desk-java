import { expect, test } from '../fixtures/clinic';

test.describe('Patient check-in and registration', () => {
  test('registers a new patient and adds them to the waiting room', async ({ app, checkIn, page, queue }) => {
    await app.openCheckIn();
    await checkIn.fill({
      fullName: 'Jordan Hale',
      phoneNumber: '555-010-1999',
      age: '30',
      department: 'General Medicine',
      visitReason: 'Sore throat',
      priority: 'URGENT',
      checkInNow: true,
    });
    await checkIn.submit();

    await expect(app.toast()).toBeVisible();
    await expect(app.toastMessage()).toContainText('Jordan Hale was registered as P-1009');
    await expect(app.toastMessage()).toContainText('waiting room');

    await app.openQueue();
    await expect(page.getByTestId('queue-table')).toContainText('Jordan Hale');
    await queue.filterBy('WAITING');
    await expect(page.getByTestId('queue-table')).toContainText('Jordan Hale');
  });

  test('shows validation errors when required fields are missing or invalid', async ({ app, checkIn, page }) => {
    await app.openCheckIn();
    await page.getByTestId('patient-fullname').fill('A');
    await page.getByTestId('patient-phone').fill('123');
    await page.getByTestId('patient-age').fill('140');
    await checkIn.submit();

    await expect(page.getByTestId('checkin-form-error')).toBeVisible();
    await expect(page.getByTestId('error-fullname')).toHaveText('Full name must be at least 2 characters');
    await expect(page.getByTestId('error-phone')).toContainText('valid phone number');
    await expect(page.getByTestId('error-age')).toContainText('Age must be between 0 and 120');
    await expect(page.getByTestId('error-department')).toHaveText('Department is required');
    await expect(page.getByTestId('error-reason')).toHaveText('Visit reason is required');
  });
});
