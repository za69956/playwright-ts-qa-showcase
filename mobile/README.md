# Appium + WebdriverIO + TypeScript: Android app tests

[![mobile](https://github.com/za69956/playwright-ts-qa-showcase/actions/workflows/mobile.yml/badge.svg)](https://github.com/za69956/playwright-ts-qa-showcase/actions/workflows/mobile.yml)

Native Android tests for a shopping app, [Sauce Labs My Demo App](https://github.com/saucelabs/my-demo-app-android) (open-source demo app, downloaded from its latest release in CI). They run on a real Android emulator (API 30, Pixel 5 profile) in GitHub Actions on every push.

## What is covered (12 tests)

| Area | What the tests check |
|---|---|
| **Catalog** | Product details show the same name and price as the catalog card; sorting by price ascending and descending |
| **Cart** | Badge, item count and **total add up** for two products and quantities (expected total computed by the test from the price list, not read from the app); removing a product re-prices the cart; empty-cart state with a way back to shopping; cart survives the app going to the background |
| **Login** | Empty form, missing password, **locked-out user**, valid sign-in (menu switches to "Log Out") |
| **Known defect** | [MOBILE-02](../BUGS.md): tapping the second product card crashes the app. The test asserts today's behaviour, so it turns red once the fix lands |

## How it is built

- **Appium 4 + UiAutomator2**, driven by **WebdriverIO + Mocha** in **TypeScript**; Appium is started by `@wdio/appium-service`, no global installs.
- **Page objects** (`test/pages`): catalog, product, cart, login. Locators use resource ids and accessibility ids (content-desc); XPath only where the app gives no better hook.
- **Clean state per test**: the app is stopped, its data wiped (`mobile: clearApp`) and started again.
- **Evidence on failure**: screenshot + page source saved to the report, plus a one-line summary of what was on screen in the CI log, so most failures can be triaged without re-running.
- **CI** (`.github/workflows/mobile.yml`): KVM-enabled emulator via `reactivecircus/android-emulator-runner`, JUnit report, Appium log and screenshots uploaded as artifacts.

## Run it locally

Needs Node 22, Java 17, Android SDK with a running emulator or a device (`adb devices`).

```bash
cd mobile
npm ci
# get the APK from https://github.com/saucelabs/my-demo-app-android/releases into apps/mda.apk
npm test
```
