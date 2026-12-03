import { Page, Locator } from '@playwright/test';

// The 3 checkout screens:
// 1) "Your Information"  2) "Overview"  3) "Complete"
export class CheckoutPage {
  readonly page: Page;

  // Step 1: your information
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;

  // Step 2: overview
  readonly itemPrices: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;

  // Step 3: complete
  readonly completeHeader: Locator;

  constructor(page: Page) {
    this.page = page;

    this.firstNameInput = page.getByTestId('firstName');
    this.lastNameInput = page.getByTestId('lastName');
    this.postalCodeInput = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.cancelButton = page.getByTestId('cancel');
    this.errorMessage = page.getByTestId('error');

    this.itemPrices = page.getByTestId('inventory-item-price');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');

    this.completeHeader = page.getByTestId('complete-header');
  }

  async fillInformation(firstName: string, lastName: string, postalCode: string) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
    await this.continueButton.click();
  }

  // "Item total: $39.98" -> 39.98
  private async amount(label: Locator): Promise<number> {
    const text = (await label.textContent()) ?? '';
    return parseFloat(text.split('$')[1]);
  }

  async getSubtotal() { return this.amount(this.subtotalLabel); }
  async getTax() { return this.amount(this.taxLabel); }
  async getTotal() { return this.amount(this.totalLabel); }

  async getItemPrices(): Promise<number[]> {
    // allTextContents() does NOT wait, so wait for the overview to load first.
    // Without this line the test was flaky: it read an empty list on slower devices.
    await this.finishButton.waitFor();
    const texts = await this.itemPrices.allTextContents();
    return texts.map((t) => parseFloat(t.replace('$', '')));
  }
}
