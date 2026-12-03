import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage } from '../../pages/InventoryPage';
import { CartPage } from '../../pages/CartPage';
import { CheckoutPage } from '../../pages/CheckoutPage';

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';

test.describe('Checkout', () => {
  let inventory: InventoryPage;
  let checkout: CheckoutPage;

  // Every test starts logged in, with 2 products in the cart, on "Your Information"
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await loginPage.login('standard_user', 'secret_sauce');

    inventory = new InventoryPage(page);
    await inventory.addToCart(BACKPACK);
    await inventory.addToCart(BIKE_LIGHT);
    await inventory.openCart();

    await new CartPage(page).checkoutButton.click();
    checkout = new CheckoutPage(page);
  });

  test('full purchase ends with "Thank you for your order!" and an empty cart', async () => {
    await checkout.fillInformation('Marina', 'Tharwat', '71511');
    await checkout.finishButton.click();

    await expect(checkout.completeHeader).toHaveText('Thank you for your order!');
    await expect(inventory.cartBadge).toBeHidden();
  });

  test('overview: item total equals the sum of the item prices', async () => {
    await checkout.fillInformation('Marina', 'Tharwat', '71511');

    const prices = await checkout.getItemPrices();
    expect(prices).toHaveLength(2);
    const sum = prices.reduce((a, b) => a + b, 0);
    expect(await checkout.getSubtotal()).toBeCloseTo(sum, 2);
  });

  test('overview: total equals item total plus tax', async () => {
    await checkout.fillInformation('Marina', 'Tharwat', '71511');

    const subtotal = await checkout.getSubtotal();
    const tax = await checkout.getTax();
    expect(await checkout.getTotal()).toBeCloseTo(subtotal + tax, 2);
  });

  test('cancel on "Your Information" goes back to the cart', async ({ page }) => {
    await checkout.cancelButton.click();

    await expect(page).toHaveURL(/cart/);
  });

  // The same test, run 3 times with different data (data-driven test)
  const missingFields = [
    { first: '', last: 'Tharwat', zip: '71511', error: 'First Name is required' },
    { first: 'Marina', last: '', zip: '71511', error: 'Last Name is required' },
    { first: 'Marina', last: 'Tharwat', zip: '', error: 'Postal Code is required' },
  ];

  for (const data of missingFields) {
    test(`empty field shows "${data.error}"`, async ({ page }) => {
      await checkout.fillInformation(data.first, data.last, data.zip);

      await expect(checkout.errorMessage).toContainText(data.error);
      await expect(page).toHaveURL(/checkout-step-one/);
    });
  }
});
