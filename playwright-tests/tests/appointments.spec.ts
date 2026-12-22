import { expect, test } from '../fixtures/clinic';

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

test.describe('Appointment scheduling', () => {
  test('books an appointment and checks the patient in', async ({ app, appointments, page }) => {
    await app.openAppointments();
    await appointments.book({
      patientId: 'P-1003',
      department: 'Dermatology',
      doctorName: 'Dr. Sofia Alvarez',
      date: todayIsoDate(),
      timeSlot: '16:00',
      notes: 'Follow-up for rash',
    });

    await expect(app.toastMessage()).toContainText('booked for Elena Vasquez');
    await expect(page.getByTestId('appointments-table')).toContainText('Elena Vasquez');
    await expect(page.getByTestId('appointments-table')).toContainText('Dr. Sofia Alvarez');

    const bookedRow = page.locator('[data-testid^="appointment-row-"]').filter({ hasText: '16:00' }).filter({ hasText: 'Elena Vasquez' });
    await expect(bookedRow).toBeVisible();
    const testId = await bookedRow.getAttribute('data-testid');
    const appointmentId = testId?.replace('appointment-row-', '') ?? '';

    await appointments.checkIn(appointmentId);
    await expect(appointments.status(appointmentId)).toHaveText('Checked in');
  });

  test('cancels a scheduled appointment', async ({ app, appointments }) => {
    await app.openAppointments();
    await expect(appointments.status('A-3001')).toHaveText('Scheduled');
    await appointments.cancel('A-3001');
    await expect(appointments.status('A-3001')).toHaveText('Cancelled');
    await expect(appointments.row('A-3001')).toContainText('Maya Thompson');
  });
});
