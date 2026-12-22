import { type Page } from '@playwright/test';

export class DirectoryPage {
  constructor(private readonly page: Page) {}

  async search(query: string) {
    await this.page.getByTestId('patient-search').fill(query);
    await this.page.getByTestId('patient-search-submit').click();
  }

  row(id: string) {
    return this.page.getByTestId(`patient-row-${id}`);
  }

  async openEditor(id: string) {
    await this.page.getByTestId(`patient-edit-${id}`).click();
  }

  async saveEdits(fields: { fullName?: string; phoneNumber?: string; age?: string; visitReason?: string }) {
    if (fields.fullName) await this.page.getByTestId('edit-fullname').fill(fields.fullName);
    if (fields.phoneNumber) await this.page.getByTestId('edit-phone').fill(fields.phoneNumber);
    if (fields.age) await this.page.getByTestId('edit-age').fill(fields.age);
    if (fields.visitReason) await this.page.getByTestId('edit-reason').fill(fields.visitReason);
    await this.page.getByTestId('patient-save').click();
  }
}
