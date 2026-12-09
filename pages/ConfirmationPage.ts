import { Page, expect } from '@playwright/test';

export class ConfirmationPage {
  constructor(private readonly page: Page) {}

  async expectPaid(totalEur: string) {
    await expect(this.page.getByRole('heading', { name: 'Thank you!' })).toBeVisible();
    await expect(this.page.getByTestId('order-id')).toHaveText(/^ORD-\d+$/);
    await expect(this.page.getByTestId('order-total')).toHaveText(totalEur);
    return (await this.page.getByTestId('order-id').textContent())!;
  }
}
