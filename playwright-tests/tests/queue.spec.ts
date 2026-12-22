import { expect, test } from '../fixtures/clinic';

test.describe('Waiting room queue', () => {
  test('completes the current patient, calls the next highest priority patient, and filters the queue', async ({
    app,
    queue,
  }) => {
    await app.openQueue();
    await expect(queue.nowServing()).toContainText('Aisha Rahman');
    await expect(queue.status('Q-2004')).toHaveText('Called');

    await queue.complete('Q-2004');
    await expect(queue.status('Q-2004')).toHaveText('Completed');
    await expect(queue.nowServing()).toHaveText('Now serving: none');

    await queue.callNext();
    await expect(queue.nowServing()).toContainText('Owen Kim');
    await expect(queue.status('Q-2001')).toHaveText('Called');

    await queue.complete('Q-2001');
    await expect(queue.status('Q-2001')).toHaveText('Completed');

    await queue.filterBy('COMPLETED');
    await expect(queue.row('Q-2001')).toBeVisible();
    await expect(queue.row('Q-2004')).toBeVisible();
    await expect(queue.row('Q-2002')).toHaveCount(0);

    await queue.filterBy('WAITING');
    await expect(queue.row('Q-2002')).toBeVisible();
    await expect(queue.status('Q-2002')).toHaveText('Waiting');
  });

  test('adds a scheduled patient to the queue after appointment check-in', async ({ app, appointments, queue, page }) => {
    await app.openAppointments();
    await appointments.checkIn('A-3001');
    await expect(appointments.status('A-3001')).toHaveText('Checked in');

    await app.openQueue();
    await queue.filterBy('WAITING');
    await expect(page.getByTestId('queue-table')).toContainText('Maya Thompson');
  });
});
