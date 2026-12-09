import { byId, scrollToText } from './selectors.js';
import catalog from './catalog.page.js';

class LoginPage {
  get username() { return byId('nameET'); }
  get password() { return byId('passwordET'); }
  get submit() { return byId('loginBtn'); }
  get usernameError() { return byId('nameErrorTV'); }
  get passwordError() { return byId('passwordErrorTV'); }

  async open() {
    await catalog.openMenu();
    await scrollToText('Log In').click();
    await this.username.waitForDisplayed();
  }

  async login(user: string, pass: string) {
    if (user) await this.username.setValue(user);
    if (pass) await this.password.setValue(pass);
    if (await driver.isKeyboardShown()) await driver.hideKeyboard();
    await this.submit.click();
  }
}

export default new LoginPage();
