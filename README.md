# Playwright + TypeScript QA showcase: checkout, VAT and refunds

[![tests](https://github.com/za69956/playwright-ts-qa-showcase/actions/workflows/tests.yml/badge.svg)](https://github.com/za69956/playwright-ts-qa-showcase/actions/workflows/tests.yml)
· **[Latest HTML test report](https://za69956.github.io/playwright-ts-qa-showcase/)**

![Suite overview](docs/cover.png)

A test suite I built to show how I automate a web app where **the money has to add up**: cart, discount, VAT by country, idempotent payment and refunds. The system under test is a small demo shop included in this repo (`app/`), so the suite runs the same way locally and in CI. All data is fictional.

## What is covered (40 tests)

| Layer | What the tests check |
|---|---|
| **API** (`tests/api`) | Auth (401 paths); pricing for 3 countries with an **independent oracle** for subtotal, discount, VAT and total, incl. rounding; input validation (422 for 6 bad payloads); **idempotent retries** (same `Idempotency-Key` → same order, no double charge); **access control** (one user cannot read another user's order); partial and full refunds |
| **UI** (`tests/ui`), desktop Chrome + Pixel 7 emulation | Sign-in errors; the amounts on the cart summary, the confirmation page and the API response all match; VAT re-pricing when the country changes; invalid discount code blocks the order |
| **Accessibility** | axe-core scan (WCAG 2 A/AA) of the sign-in and shop pages; fails on serious or critical violations |
| **Known defect** | [BUG-01](BUGS.md): a refund larger than the amount paid is accepted. Reproduced by a `test.fail` test that turns red once the fix lands |

## How it is built

- **Page Object Model** (`pages/`): tests talk in user terms (`shop.add('Cotton T-shirt', 2)`), locators live in one place and use roles and labels, not CSS paths.
- **Custom fixture** (`fixtures/api.ts`): resets the app state and gives each test `login()` and `createOrder()` helpers.
- **Expected values are computed by the test**, not copied from the app (`expectedTotals()`), so a pricing bug cannot hide behind a snapshot.
- **Data-driven** cases for pricing, validation and refund amounts.
- **CI** (GitHub Actions): type check, Chromium with system deps, API + desktop + mobile projects, HTML report as an artifact and on GitHub Pages; trace, screenshot and video kept on failure, one retry in CI.

## Related: manual test plan

[Stripe checkout test plan (PDF, 2 pages)](docs/stripe-test-plan/Stripe-Checkout-Test-Plan-Sample.pdf): risks, Stripe test cards, 18 cases for payments, 3D Secure, webhooks, refunds and disputes, entry/exit criteria and a sample run report. The same money rules this suite automates.

## Run it locally

```bash
npm ci
npx playwright install chromium
npx playwright test            # all projects
npx playwright test --project=api
npx playwright show-report
```

Test users: `demo@shop.test` / `demo123` and `other@shop.test` / `other123` (fictional, local demo only).

## Project layout

```
app/                 demo shop (Express + vanilla JS), in-memory data
pages/               page objects: LoginPage, ShopPage, ConfirmationPage
fixtures/            API fixture, test users, pricing oracle
tests/api/           auth, orders (pricing, validation, idempotency, access), refunds
tests/ui/            login, checkout, accessibility
.github/workflows/   CI: type check, tests, report publishing
```

---
Illia Baltin · QA Engineer (API, web, AI-agent testing) · [Upwork](https://www.upwork.com/freelancers/illiabaltin)
