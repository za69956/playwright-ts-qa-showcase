import login from '../pages/login.page.js';
import catalog from '../pages/catalog.page.js';
import { restartApp, scrollToText } from '../pages/selectors.js';
import { USERS } from '../data.js';

describe('Login', () => {
  beforeEach(async () => {
    await restartApp();
    await catalog.waitForLoaded();
    await login.open();
  });

  it('empty form: shows "Username is required"', async () => {
    await login.login('', '');
    await expect(login.usernameError).toHaveText('Username is required');
  });

  it('username without password: shows "Enter Password"', async () => {
    await login.login(USERS.valid.name, '');
    await expect(login.passwordError).toHaveText('Enter Password');
  });

  it('locked-out user cannot sign in', async () => {
    await login.login(USERS.locked.name, USERS.locked.pass);
    await expect(login.passwordError).toHaveText('Sorry this user has been locked out.');
    await expect(login.submit).toBeDisplayed();
  });

  it('valid user signs in and the menu offers "Log Out"', async () => {
    await login.login(USERS.valid.name, USERS.valid.pass);
    await catalog.waitForLoaded();
    await catalog.openMenu();
    await expect(scrollToText('Log Out')).toBeDisplayed();
  });
});
