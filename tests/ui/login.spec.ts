import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { users } from '../../fixtures/test-data';

test('wrong password shows an error and keeps the user on the sign-in form', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await login.signIn(users.demo.email, 'wrong');
  await expect(login.error).toHaveText('invalid email or password');
  await expect(page.getByRole('heading', { name: 'Catalog' })).toBeHidden();
});

test('the password field masks input', async ({ page }) => {
  const login = new LoginPage(page);
  await login.open();
  await expect(login.password).toHaveAttribute('type', 'password');
});
