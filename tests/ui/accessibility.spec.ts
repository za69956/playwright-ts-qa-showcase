import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { LoginPage } from '../../pages/LoginPage';
import { ShopPage } from '../../pages/ShopPage';
import { users } from '../../fixtures/test-data';

test('sign-in page has no serious accessibility violations (axe, WCAG 2 A/AA)', async ({ page }) => {
  await new LoginPage(page).open();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));
  expect(serious, serious.map((v) => `${v.id}: ${v.help}`).join('\n')).toEqual([]);
});

test('shop page has no serious accessibility violations (axe, WCAG 2 A/AA)', async ({ page, request }) => {
  await request.post('/api/test/reset');
  const login = new LoginPage(page);
  await login.open();
  await login.signIn(users.demo.email, users.demo.password);
  const shop = new ShopPage(page);
  await shop.expectLoaded(users.demo.name);
  await shop.add('Ceramic mug');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''));
  expect(serious, serious.map((v) => `${v.id}: ${v.help}`).join('\n')).toEqual([]);
});
