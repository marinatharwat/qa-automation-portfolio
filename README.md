# QA Automation Portfolio

[![Tests](https://github.com/marinatharwat/qa-automation-portfolio/actions/workflows/tests.yml/badge.svg)](https://github.com/marinatharwat/qa-automation-portfolio/actions/workflows/tests.yml)

Automated tests for a web shop and a REST API, run on every push by GitHub Actions.

| Layer | Tool | Target | Tests |
|---|---|---|---|
| Web E2E | Playwright + TypeScript | [saucedemo.com](https://www.saucedemo.com) | 19 tests × 3 devices = 57 |
| API | Playwright `request` | [restful-booker](https://restful-booker.herokuapp.com/apidoc/index.html) | 11 |
| API | Postman + Newman | restful-booker | 9 requests, 17 assertions |

Both targets are public sites built for testing practice.

## What is covered

**Web (saucedemo.com)**, run on Desktop Chrome, Android (Pixel 7) and iPhone 14 (Safari):

- **Login:** valid login, wrong password, locked-out user, empty username, empty password
- **Products and cart:** product count, add one or two products, remove a product, cart contents, sort by price and by name
- **Checkout:** full purchase, item total equals the sum of prices, total equals item total plus tax, cancel, required-field errors (data-driven)

**API (restful-booker):**

- **Auth:** valid token, wrong password
- **CRUD:** create, read one, read list, full update (PUT), partial update (PATCH), delete
- **Negative:** update without a token (403), read a deleted or missing booking (404)

## Project structure

```
pages/                     Page Object Model: one class per page
  LoginPage.ts
  InventoryPage.ts
  CartPage.ts
  CheckoutPage.ts
tests/
  ui/                      Web E2E tests (run on 3 devices)
    login.spec.ts
    cart.spec.ts
    checkout.spec.ts
  api/
    booking.spec.ts        REST API tests
postman/
  restful-booker.postman_collection.json
.github/workflows/
  tests.yml                CI pipeline
playwright.config.ts       Devices, base URLs, reports
```

## Approach

- **Page Object Model.** Locators and actions live in `pages/`. Tests read as user steps, and a UI change is fixed in one place.
- **Stable locators.** `getByRole`, `getByPlaceholder` and `data-test` IDs, never long CSS or XPath.
- **Independent tests.** Each test logs in and builds its own state, so tests run in parallel and in any order.
- **Checks that compute.** Sorting and price tests calculate the expected result instead of hard-coding it.
- **Data-driven tests.** One test body runs over a table of inputs (checkout required fields).
- **Failure evidence.** A failed test saves a screenshot and a trace to replay step by step.

## Bugs found

| # | Area | Bug | Expected | Actual | Status |
|---|---|---|---|---|---|
| 1 | API `POST /auth` | Wrong password returns a success status | `401 Unauthorized` | `200 OK` with `{"reason":"Bad credentials"}` | Covered by a `test.fail()` test that will alert when fixed |
| 2 | API `DELETE /booking/:id` | Delete returns an unusual status code | `200 OK` or `204 No Content` | `201 Created` | Documented; test asserts current behaviour |

**Bug 1 — details**

- **Steps:** `POST /auth` with body `{"username":"admin","password":"wrong"}`
- **Expected:** `401 Unauthorized`
- **Actual:** `200 OK`
- **Impact:** Clients that check the status code treat a failed login as a success.
- **Severity:** Medium

## Flaky test fixed

The "item total" checkout test failed only on iPhone. The trace showed it read the price list before the overview page had loaded, because `allTextContents()` does not wait. The fix waits for the page first; the suite then passed 171 of 171 runs with `--repeat-each=3`.

## Run it locally

Requires Node.js 18 or newer.

```bash
npm ci
npx playwright install chromium webkit

npm test               # all Playwright tests (web + API)
npm run test:ui        # web tests on 3 devices
npm run test:api       # API tests
npm run test:postman   # Postman collection via Newman
npm run test:headed    # watch the browser run the web tests
npm run report         # open the HTML report
```

## CI

`.github/workflows/tests.yml` runs two jobs on every push and pull request:

1. **Playwright:** web tests on 3 devices plus API tests. The HTML report is uploaded as a build artifact.
2. **Postman:** the collection runs through Newman.
