import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage } from '../../pages/InventoryPage';
import { CartPage } from '../../pages/CartPage';

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';

test.describe('Products and cart', () => {
  let inventory: InventoryPage;

  // Every test starts logged in, on the products page
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await loginPage.login('standard_user', 'secret_sauce');
    inventory = new InventoryPage(page);
  });

  test('products page shows 6 products', async () => {
    await expect(inventory.items).toHaveCount(6);
  });

  test('adding one product shows 1 on the cart badge', async () => {
    await inventory.addToCart(BACKPACK);

    await expect(inventory.cartBadge).toHaveText('1');
  });

  test('adding two products shows 2 on the cart badge', async () => {
    await inventory.addToCart(BACKPACK);
    await inventory.addToCart(BIKE_LIGHT);

    await expect(inventory.cartBadge).toHaveText('2');
  });

  test('removing the only product hides the cart badge', async () => {
    await inventory.addToCart(BACKPACK);
    await inventory.removeFromCart(BACKPACK);

    await expect(inventory.cartBadge).toBeHidden();
  });

  test('added products appear in the cart', async ({ page }) => {
    await inventory.addToCart(BACKPACK);
    await inventory.addToCart(BIKE_LIGHT);
    await inventory.openCart();

    const cart = new CartPage(page);
    await expect(cart.itemNames).toHaveText([BACKPACK, BIKE_LIGHT]);
  });

  test('sorting by price low to high orders the prices ascending', async () => {
    await inventory.sortBy('lohi');

    const prices = await inventory.getPrices();
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  test('sorting by name Z to A orders the names descending', async () => {
    await inventory.sortBy('za');

    const names = await inventory.itemNames.allTextContents();
    const sorted = [...names].sort().reverse();
    expect(names).toEqual(sorted);
  });
});
