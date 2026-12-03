import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    // SLOW=1 slows every step down so you can watch the browser
    launchOptions: { slowMo: process.env.SLOW ? 700 : 0 },
  },

  projects: [
    // ---- Web UI tests (saucedemo.com): run on a desktop browser and 2 phones ----
    {
      name: 'desktop-chrome',
      testDir: './tests/ui',
      use: { ...devices['Desktop Chrome'], baseURL: 'https://www.saucedemo.com', testIdAttribute: 'data-test' },
    },
    {
      name: 'mobile-android',
      testDir: './tests/ui',
      use: { ...devices['Pixel 7'], baseURL: 'https://www.saucedemo.com', testIdAttribute: 'data-test' },
    },
    {
      name: 'mobile-iphone',
      testDir: './tests/ui',
      use: { ...devices['iPhone 14'], baseURL: 'https://www.saucedemo.com', testIdAttribute: 'data-test' },
    },

    // ---- API tests (restful-booker): no browser, just HTTP requests ----
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: 'https://restful-booker.herokuapp.com',
        extraHTTPHeaders: { Accept: 'application/json' },
      },
    },
  ],
});
