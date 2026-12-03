import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';

test.describe('Login', () => {
  let loginPage: LoginPage;

  // Runs before every test: open the login page
  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.open();
  });

  test('valid credentials open the products page', async ({ page }) => {
    await loginPage.login('standard_user', 'secret_sauce');

    await expect(page).toHaveURL(/inventory/);
    await expect(page.getByText('Products')).toBeVisible();
  });

  test('wrong password shows an error and stays on login', async ({ page }) => {
    await loginPage.login('standard_user', '123');

    await expect(loginPage.errorMessage).toContainText('Username and password do not match');
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('locked out user cannot log in', async ({ page }) => {
    await loginPage.login('locked_out_user', 'secret_sauce');

    await expect(loginPage.errorMessage).toContainText('this user has been locked out');
    await expect(page).not.toHaveURL(/inventory/);
  });

  test('empty username shows "Username is required"', async () => {
    await loginPage.login('', 'secret_sauce');

    await expect(loginPage.errorMessage).toContainText('Username is required');
  });

  test('empty password shows "Password is required"', async () => {
    await loginPage.login('standard_user', '');

    await expect(loginPage.errorMessage).toContainText('Password is required');
  });
});
