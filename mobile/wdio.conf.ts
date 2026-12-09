import path from 'node:path';
import fs from 'node:fs';

const APK = process.env.APK_PATH || path.resolve('apps/mda.apk');
const OUT = path.resolve('reports');
fs.mkdirSync(path.join(OUT, 'screenshots'), { recursive: true });

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.spec.ts'],
  maxInstances: 1,
  logLevel: 'warn',
  bail: 0,
  waitforTimeout: 15_000,
  connectionRetryTimeout: 180_000,
  connectionRetryCount: 2,
  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: 180_000 },
  reporters: ['spec', ['junit', { outputDir: path.join(OUT, 'junit'), outputFileFormat: () => 'results.xml' }]],

  // Starts a local Appium server for the run (Appium 4 + UiAutomator2 driver from devDependencies).
  services: [['appium', { command: 'appium', logPath: OUT, args: { relaxedSecurity: true } }]],

  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': process.env.DEVICE_NAME || 'Android Emulator',
      'appium:app': APK,
      'appium:appPackage': 'com.saucelabs.mydemoapp.android',
      'appium:appWaitActivity': '*',
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 240,
      'appium:uiautomator2ServerInstallTimeout': 120_000,
      'appium:adbExecTimeout': 120_000,
    },
  ],

  // Evidence for failed tests: a screenshot and the page source next to the JUnit report.
  afterTest: async function (test, _context, { passed }) {
    if (passed) return;
    const name = `${test.parent} - ${test.title}`.replace(/[^\w-]+/g, '_').slice(0, 120);
    await browser.saveScreenshot(path.join(OUT, 'screenshots', `${name}.png`));
    const source = await browser.getPageSource();
    fs.writeFileSync(path.join(OUT, 'screenshots', `${name}.xml`), source);
    // Short summary of what was on screen, so the CI log alone is enough to triage.
    const seen = [...source.matchAll(/(?:text|content-desc|resource-id)="([^"]+)"/g)]
      .map((m) => m[1].replace('com.saucelabs.mydemoapp.android:id/', '#'))
      .filter((v, i, a) => v && a.indexOf(v) === i)
      .slice(0, 60);
    console.log(`On screen at failure: ${seen.join(' | ')}`);
  },
};
