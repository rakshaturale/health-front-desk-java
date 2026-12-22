import { expect, test } from '../fixtures/clinic';

test.describe('Patient directory and search', () => {
  test('searches by name, ID, and phone number', async ({ app, directory, page }) => {
    await app.openDirectory();

    await directory.search('Maya');
    await expect(directory.row('P-1001')).toBeVisible();
    await expect(page.getByTestId('patients-table')).not.toContainText('Noah Patel');

    await directory.search('P-1006');
    await expect(directory.row('P-1006')).toContainText('Owen Kim');

    await directory.search('555-010-1005');
    await expect(directory.row('P-1005')).toContainText('Aisha Rahman');
  });

  test('views and edits a patient record', async ({ app, directory, page }) => {
    await app.openDirectory();
    await directory.search('Chloe Martin');
    await directory.openEditor('P-1007');

    await expect(page.getByTestId('patient-detail-panel')).toBeVisible();
    await expect(page.getByTestId('detail-id')).toHaveText('P-1007');

    await directory.saveEdits({
      fullName: 'Chloe Martin-Lee',
      phoneNumber: '555-010-1777',
      visitReason: 'Updated lab review',
    });

    await expect(app.toastMessage()).toContainText('Chloe Martin-Lee was updated');
    await directory.search('Martin-Lee');
    await expect(directory.row('P-1007')).toContainText('Chloe Martin-Lee');
    await expect(directory.row('P-1007')).toContainText('555-010-1777');
  });
});
