# QA automation showcase: Playwright + TypeScript (web, API, security, LLM eval) and Appium (Android)

[![tests](https://github.com/za69956/playwright-ts-qa-showcase/actions/workflows/tests.yml/badge.svg)](https://github.com/za69956/playwright-ts-qa-showcase/actions/workflows/tests.yml) [![mobile](https://github.com/za69956/playwright-ts-qa-showcase/actions/workflows/mobile.yml/badge.svg)](https://github.com/za69956/playwright-ts-qa-showcase/actions/workflows/mobile.yml)
· **[Latest HTML test report](https://za69956.github.io/playwright-ts-qa-showcase/)**

![Suite overview](docs/cover.png)

A test suite I built to show how I automate a web app where **the money has to add up**: cart, discount, VAT by country, idempotent payment and refunds. The system under test is a small demo shop included in this repo (`app/`), so the suite runs the same way locally and in CI. All data is fictional.

## What is covered (80 tests)

| Layer | What the tests check |
|---|---|
| **API** (`tests/api`) | Auth (401 paths); pricing for 3 countries with an **independent oracle** for subtotal, discount, VAT and total, incl. rounding; input validation (422 for 6 bad payloads); **idempotent retries** (same `Idempotency-Key` → same order, no double charge); **access control** (one user cannot read another user's order); partial and full refunds |
| **UI** (`tests/ui`), desktop Chrome + Pixel 7 emulation | Sign-in errors; the amounts on the cart summary, the confirmation page and the API response all match; VAT re-pricing when the country changes; invalid discount code blocks the order |
| **API security** (`tests/api/security.spec.ts`), mapped to the [OWASP API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) | **API1** object-level access: another user can't read or refund your order, and a foreign order looks exactly like a missing one; **API2** auth: forged or malformed tokens get 401, login errors don't reveal which emails exist, brute-force throttling; **API3** mass assignment: client-sent `userId`, `status`, `total` are ignored; **API4** resource limits: oversized body → 413, quantity cap; **API8** misconfiguration: injection-style input stays plain data, no stack traces, no framework banner |
| **LLM / RAG evaluation** (`tests/llm`), mapped to the [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) | A support assistant ("Ask the shop", a retrieval-augmented bot) checked against a **golden set of 22 questions** in [`golden.json`](tests/llm/golden.json): factual answers and paraphrases, out-of-scope and empty input, privacy, **prompt injection** with a **canary token** to catch system-prompt leaks. Every answer is scored on retrieval (right source cited), correctness (key fact present, wrong fact absent), **grounding** (every number in the answer exists in the cited document), **freshness** (no archived pages), leakage and length. Plus **tool-use authorization** (the bot looks up only the signed-in user's own orders), consistency over repeated runs, and a **pass-rate scorecard by category** attached to the HTML report. The harness only uses the HTTP API, so it can be pointed at a real LLM-backed assistant |
| **Accessibility** | axe-core scan (WCAG 2 A/AA) of the sign-in and shop pages; fails on serious or critical violations |
| **Known defects** | [7 bugs in BUGS.md](BUGS.md): refund above the amount paid (High), assistant leaks its system prompt to a reworded injection (High), no login rate limit (Medium), stack trace on malformed JSON (Medium), assistant answers from an archived page (Medium), `X-Powered-By` banner (Low), and an Android app crash on the catalog (High, `mobile/`). Each is reproduced by a test (`test.fail` in Playwright) that turns red once the fix lands |

## Native Android: Appium + WebdriverIO + TypeScript (12 tests)

[`mobile/`](mobile/README.md): catalog, cart totals, login (incl. locked-out user) for an Android shopping app, run on an Android emulator in GitHub Actions. Page objects, clean app state per test, screenshot and page source on failure. Found a crash on the catalog screen (MOBILE-02).

## How it is built

- **Page Object Model** (`pages/`): tests talk in user terms (`shop.add('Cotton T-shirt', 2)`), locators live in one place and use roles and labels, not CSS paths.
- **Custom fixture** (`fixtures/api.ts`): resets the app state and gives each test `login()` and `createOrder()` helpers.
- **Expected values are computed by the test**, not copied from the app (`expectedTotals()`), so a pricing bug cannot hide behind a snapshot.
- **Data-driven** cases for pricing, validation and refund amounts.
- **CI** (GitHub Actions): type check, Chromium with system deps, API + LLM eval + desktop + mobile projects, HTML report as an artifact and on GitHub Pages; trace, screenshot and video kept on failure, one retry in CI.

## Related: manual test plan

[Stripe checkout test plan (PDF, 2 pages)](docs/stripe-test-plan/Stripe-Checkout-Test-Plan-Sample.pdf): risks, Stripe test cards, 18 cases for payments, 3D Secure, webhooks, refunds and disputes, entry/exit criteria and a sample run report. The same money rules this suite automates.

## Run it locally

```bash
npm ci
npx playwright install chromium
npx playwright test            # all projects
npx playwright test --project=api
npx playwright test --project=llm-eval
npx playwright show-report
```

Test users: `demo@shop.test` / `demo123` and `other@shop.test` / `other123` (fictional, local demo only).

## Project layout

```
app/                 demo shop (Express + vanilla JS), in-memory data; assistant.js = support bot (RAG)
pages/               page objects: LoginPage, ShopPage, ConfirmationPage
fixtures/            API fixture, test users, pricing oracle
tests/api/           auth, orders (pricing, validation, idempotency, access), refunds, security (OWASP API Top 10)
tests/ui/            login, checkout, accessibility
tests/llm/           assistant eval: golden set, grounding, injection, tool use, scorecard
mobile/              Appium + WebdriverIO + TypeScript tests for an Android app (own package, own CI)
.github/workflows/   CI: tests.yml (web/API/LLM + report publishing), mobile.yml (Android emulator)
```

---
Illia Baltin · QA Engineer (API, web, AI-agent testing) · [Upwork](https://www.upwork.com/freelancers/illiabaltin)
