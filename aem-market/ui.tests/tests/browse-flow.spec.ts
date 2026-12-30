// Home, search, detail and store against a real backend. It only reads.
import { expect, test } from '@playwright/test';
import { openAsVisitor } from '../shared/site-tests';

const backend = process.env.BACKEND_URL?.replace(/\/$/, '');

test('browseFlow', async ({ context, page, baseURL, request }) => {
  test.skip(!backend, 'Set BACKEND_URL to the backend of the site to run this test.');
  const answer = await request.get(`${backend}/api/listings?size=1`);
  expect(answer.status()).toBe(200);
  const newest = (await answer.json()).items[0];
  test.skip(!newest, `No post exists at ${backend}.`);
  await openAsVisitor(context, baseURL!);
  const methods = new Set<string>();
  page.on('request', (sent) => {
    if (sent.url().startsWith(`${backend}/`)) {
      methods.add(sent.method());
    }
  });
  const ready = page.locator('[data-bn][data-state="ready"]');
  const heading = page.getByRole('heading', { level: 1 });

  await page.goto('/content/birdnest-market/en.html');
  // The pages call the address of the OSGi setting, not BACKEND_URL.
  await expect(page.locator('main')).toHaveAttribute('data-api-url', backend!);
  await expect(ready.locator('.bn-card').first()).toBeVisible();
  const search = page.getByRole('search');
  await search.getByRole('combobox').fill(newest.title.slice(0, 100));
  await search.getByRole('button', { name: 'Search', exact: true }).click();
  await ready.locator(`.bn-card a[href$="post.html?id=${newest.id}"]`).click();
  await expect(heading).toHaveText(newest.title);
  await page.getByRole('link', { name: 'View store' }).click();
  await expect(page).toHaveURL(new RegExp(`store\\.html\\?id=${newest.seller.id}$`));
  await expect(heading).toHaveText(newest.seller.name);
  await expect(ready.locator(`.bn-card a[href$="post.html?id=${newest.id}"]`)).toBeVisible();
  expect([...methods]).toEqual(['GET']);
});
