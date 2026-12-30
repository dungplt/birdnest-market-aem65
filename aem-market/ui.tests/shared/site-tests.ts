// The tests of one site. The spec file of each project passes its own test and expect, because
// each project has its own copy of @playwright/test.
import type { BrowserContext, Expect, Page, TestType } from '@playwright/test';
import { authorization } from './config';

interface Site {
  path: string;
  enTitle: string;
  viTitle: string;
}

/** The author view of a visitor: the AEM login on each author request, and no edit mode. */
export async function openAsVisitor(context: BrowserContext, baseURL: string) {
  // Not httpCredentials: the author sends a browser to its login form, not a 401 challenge.
  const author = new URL(baseURL).origin;
  await context.route((url) => url.origin === author, (route) =>
      route.continue({ headers: { ...route.request().headers(), authorization } }));
  // The links of a page have no wcmmode parameter, so the cookie keeps the visitor view.
  await context.addCookies([{ name: 'wcmmode', value: 'disabled', url: baseURL }]);
}

export function siteTests(test: TestType<any, any>, expect: Expect, site: Site) {
  const en = {
    lang: 'en',
    url: `${site.path}/en.html`,
    title: site.enTitle,
    brand: 'Birdnest Market',
    switchLabel: 'Language',
    name: 'English',
    skip: 'Skip to main content',
  };
  const vi = {
    lang: 'vi',
    url: `${site.path}/vi.html`,
    title: site.viTitle,
    brand: 'Chợ Yến Sào',
    switchLabel: 'Ngôn ngữ',
    name: 'Tiếng Việt',
    skip: 'Chuyển đến nội dung chính',
  };

  async function expectPage(page: Page, text: typeof en) {
    await expect(page).toHaveURL(text.url);
    // The author opens a page in edit mode unless the cookie below works.
    await expect(page.locator('script[src*="/authoring/"]')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('lang', text.lang);
    await expect(page).toHaveTitle(text.title);
    await expect(page.locator('.cmp-page__skiptomaincontent-link')).toHaveText(text.skip);
    await expect(page.getByRole('banner').locator('.bn-brand')).toHaveText(text.brand);
    const languages = page.getByRole('navigation', { name: text.switchLabel, exact: true });
    await expect(languages.getByRole('link')).toHaveText(['English', 'Tiếng Việt']);
    await expect(languages.locator('[aria-current="true"]')).toHaveText(text.name);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(text.title);
    await expect(page.getByRole('contentinfo'))
        .toHaveText(`© ${new Date().getFullYear()} ${text.brand}`);
  }

  test.beforeEach(({ context, baseURL }) => openAsVisitor(context, baseURL!));

  test('siteRootOpensEnglishHomePage', async ({ page }) => {
    const root = `${site.path}.html?wcmmode=disabled`;
    const response = await page.request.get(root, {
      headers: { authorization },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(302);
    const location = new URL(response.headers()['location'], response.url());
    expect(location.pathname + location.search).toBe(`${en.url}?wcmmode=disabled`);

    await page.goto(root);
    await expectPage(page, { ...en, url: `${en.url}?wcmmode=disabled` });
  });

  for (const [name, text] of [['english', en], ['vietnamese', vi]] as const) {
    test(`${name}HomePageShowsHeaderTitleAndFooter`, async ({ page }) => {
      await page.goto(text.url);
      await expectPage(page, text);
    });
  }

  test('languageSwitchFlow', async ({ page }) => {
    await page.goto(`${site.path}.html`);
    await expectPage(page, en);
    await page.getByRole('link', { name: vi.name }).click();
    await expectPage(page, vi);
    await page.getByRole('link', { name: en.name }).click();
    await expectPage(page, en);
  });

  test('homePagesHaveNoConsoleErrors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(`console: ${message.text()} ${message.location().url}`);
      }
    });
    page.on('pageerror', (error) => errors.push(`page: ${error.message}`));
    page.on('requestfailed', (request) => errors.push(`failed: ${request.url()}`));
    page.on('response', (response) => {
      if (response.status() >= 400) {
        errors.push(`${response.status()}: ${response.url()}`);
      }
    });
    for (const text of [en, vi]) {
      await page.goto(text.url, { waitUntil: 'networkidle' });
      await expectPage(page, text);
    }
    expect(errors).toEqual([]);
  });

  test('pageNeedsAemLogin', async ({ browser }) => {
    // A new context does not have the route that adds the login.
    const context = await browser.newContext();
    const page = await context.newPage();
    const response = await page.goto(`${en.url}?wcmmode=disabled`);
    const redirected = await response!.request().redirectedFrom()?.response();
    expect(redirected?.status()).toBe(302);
    await expect(page).toHaveURL(/\/libs\/granite\/core\/content\/login\.html/);
    await context.close();
  });
}
