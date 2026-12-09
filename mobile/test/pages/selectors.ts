// Small selector helpers for UiAutomator2. Prefer resource ids and accessibility ids
// (content-desc) over XPath: they are faster and survive layout changes.
export const PKG = 'com.saucelabs.mydemoapp.android';

export const byId = (id: string) => $(`android=new UiSelector().resourceId("${PKG}:id/${id}")`);
export const allById = (id: string) => $$(`android=new UiSelector().resourceId("${PKG}:id/${id}")`);
export const byDesc = (desc: string) => $(`~${desc}`);
export const byText = (text: string) => $(`android=new UiSelector().text("${text}")`);

/** Scrolls the first scrollable container until an element with this exact text is on screen. */
export const scrollToText = (text: string) =>
  $(`android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(new UiSelector().text("${text}"))`);

/** Scrolls until an element with this content-desc is on screen. */
export const scrollToDesc = (desc: string) =>
  $(`android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(new UiSelector().description("${desc}"))`);

/** Fresh app state for each test: stop the app, wipe its data, start it again. */
export async function restartApp() {
  await driver.terminateApp(PKG);
  await driver.execute('mobile: clearApp', { appId: PKG });
  await driver.activateApp(PKG);
}
