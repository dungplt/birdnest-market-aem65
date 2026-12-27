// Playwright config of the three sites. Paths are relative to the config file that exports it.
const user = process.env.AEM_USER || 'admin';
const password = process.env.AEM_PASSWORD || 'admin';

/** The AEM login. Send it to the author only, never to another host that a page calls. */
export const authorization = 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64');

export default {
  testDir: 'tests',
  workers: 1,
  reporter: 'list' as const,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: process.env.AEM_URL || 'http://localhost:4502',
    // An English browser proves that the page, not the browser, sets the language.
    locale: 'en-US',
  },
};
