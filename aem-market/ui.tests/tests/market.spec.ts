// The posts, the store and the navigation of the customer site, with a fixed backend.
import { expect, type Locator, type Page } from '@playwright/test';
import { authorization } from '../shared/config';
import { openAsVisitor } from '../shared/site-tests';
import { failure, FEATURED, GIFT, listing, ok, post, query, seller, store, summary, test } from './backend';

const ROOT = '/content/birdnest-market';
const en = (name: string) => `${ROOT}/en/${name}.html`;
const vi = (name: string) => `${ROOT}/vi/${name}.html`;
const PLACE = 'Phường Nha Trang, Tỉnh Khánh Hòa';

test.beforeEach(({ context, baseURL }) => openAsVisitor(context, baseURL!));

const list = (page: Page) => page.locator('.bn-postlist');
const cards = (page: Page) => page.locator('.bn-card');
const facts = (root: Locator, name: string) => root.locator(`[data-field="${name}"]`);
const h1 = (page: Page) => page.getByRole('heading', { level: 1 });

test('homePageShowsBannerSearchPostsAndFreeArea', async ({ page, backend }) => {
  for (const [url, text] of [
    [`${ROOT}/en.html`, ['Search posts', 'Search', 'Discover posts', 'See all posts', 'From']],
    [`${ROOT}/vi.html`,
      ['Tìm tin đăng', 'Tìm', 'Khám phá tin đăng', 'Xem tất cả tin đăng', 'Từ']],
  ] as const) {
    const [label, button, newest, all, from] = text;
    backend.calls.length = 0;
    await page.goto(url);
    await expect(page.locator('.cmp-carousel .cmp-teaser__title').first()).toBeVisible();
    const search = page.getByRole('search');
    await expect(search.getByRole('combobox', { name: label })).toBeVisible();
    await expect(search.getByRole('button', { name: button, exact: true })).toBeVisible();
    await expect(page.locator('.cmp-title').getByRole('heading', { level: 2 })).toHaveText(newest);
    await expect(cards(page)).toHaveCount(2);
    await expect(cards(page).first()).toContainText(`${from} 1.200.000 ₫ / 100 g`);
    await expect(list(page).getByRole('link', { name: all })).toBeVisible();
    // The free content area of the author: a container inside the root container.
    await expect(page.locator('main .cmp-container .container > .cmp-container')).toHaveCount(1);
    // Special posts first. Only two came back, so the list asks for others too.
    expect(backend.calls.map(query)).toEqual([
      [['size', '10'], ['sort', 'PRIORITY'], ['tagCode', 'FEATURED,TET_GIFT']],
      [['size', '10'], ['sort', 'PRIORITY']],
    ]);
  }
});

test('cardShowsAllFields', async ({ page, backend }) => {
  const image = 'https://images.example.test/card.png';
  backend.answers['/api/listings'] = ok(listing([
    summary(12, { images: [image] }),
    summary(11, { images: ['http://images.example.test/plain.png'] }),
  ]));
  await page.goto(en('posts'));
  const card = cards(page).first();
  await expect(card.getByRole('link')).toHaveAttribute('href', `${en('post')}?id=12`);
  await expect(facts(card, 'title')).toHaveText('Nest post 12');
  await expect(card.locator('.bn-card-price')).toHaveText('From 1.200.000 ₫ / 100 g');
  await expect(facts(card, 'seller')).toHaveText(seller.name);
  await expect(facts(card, 'place')).toHaveText(PLACE);
  await expect(card.locator('img')).toHaveAttribute('src', image);
  await expect(facts(card, 'out')).toBeHidden();
  // An address that is not https gives the placeholder.
  await expect(cards(page).nth(1).locator('img')).toHaveCount(0);
  await expect(facts(cards(page).nth(1), 'photo')).toHaveText('No photo');
});

test.describe('dialog properties of the list', () => {
  const name = `ui-test-lists-${Date.now()}`;
  const path = `${ROOT}/en/${name}`;
  let headers: Record<string, string>;

  test.beforeEach(async ({ request, baseURL }) => {
    const token = await request.get('/libs/granite/csrf/token.json',
        { headers: { authorization } });
    headers = { authorization, referer: baseURL!, 'csrf-token': (await token.json()).token };
    const postlist = (properties: object) => ({
      'jcr:primaryType': 'nt:unstructured',
      'sling:resourceType': 'birdnest-market/components/postlist',
      ...properties,
    });
    const title = (properties: object) => ({
      'jcr:primaryType': 'nt:unstructured',
      'sling:resourceType': 'birdnest-market/components/title',
      ...properties,
    });
    const banner = (title: string) => ({
      'jcr:primaryType': 'nt:unstructured',
      'jcr:title': title,
      'sling:resourceType': 'birdnest-market/components/teaser',
      titleFromPage: 'false',
      actionsEnabled: 'true',
      actions: {
        'jcr:primaryType': 'nt:unstructured',
        item0: { 'jcr:primaryType': 'nt:unstructured', text: 'See all posts', link: `${ROOT}/en/posts` },
      },
    });
    const banners = (more: object) => ({
      'jcr:primaryType': 'nt:unstructured',
      'sling:resourceType': 'birdnest-market/components/carousel',
      first: banner('Swiftlet nest from sellers across Vietnam'),
      ...more,
    });
    const created = await request.post(`${ROOT}/en`, {
      headers,
      form: {
        ':operation': 'import',
        ':contentType': 'json',
        ':name': name,
        ':content': JSON.stringify({
          'jcr:primaryType': 'cq:Page',
          'jcr:content': {
            'jcr:primaryType': 'cq:PageContent',
            'jcr:title': 'UI test lists',
            'cq:template': '/conf/birdnest-market/settings/wcm/templates/page',
            'sling:resourceType': 'birdnest-market/components/page',
            root: {
              'jcr:primaryType': 'nt:unstructured',
              'sling:resourceType': 'core/wcm/components/container/v1/container',
              grid: postlist({ display: 'grid', showAllLink: true }),
              row: postlist({ display: 'carousel', limit: 12 }),
              small: postlist({
                desktopColumns: 3, desktopRows: 1, mobileColumns: 1, mobileRows: 4,
                showAllLink: true, buttonText: 'More nests', buttonLink: `${ROOT}/en/store`,
              }),
              tagged: postlist({
                desktopColumns: 4, desktopRows: 1, mobileRows: 2,
                tagCodes: ['FEATURED', 'GIFT'], postOrder: 'PRIORITY', fillPosts: true,
              }),
              onlyTagged: postlist({ desktopColumns: 4, desktopRows: 1, mobileRows: 2, tagCodes: ['GIFT'] }),
              plain: title({ 'jcr:title': 'Plain title' }),
              styled: title({
                'jcr:title': 'Styled title',
                type: 'h3',
                linkURL: `${ROOT}/en/posts`,
                color: '#1E5631',
                'cq:styleIds': ['bn-font-serif', 'bn-size-xlarge'],
              }),
              unsafe: title({ 'jcr:title': 'Unsafe color', color: 'red;position:fixed' }),
              one: banners({}),
              two: banners({ autoplay: 'true', delay: '60000', second: banner('Second banner') }),
            },
          },
        }),
      },
    });
    expect(created.ok(), `create ${path}: ${created.status()}`).toBe(true);
  });

  // A hook, not "finally": it also runs when the test runs out of time.
  test.afterEach(async ({ request }) => {
    const deleted = await request.post(path, { headers, form: { ':operation': 'delete' } });
    expect(deleted.ok(), `delete ${path}: ${deleted.status()}`).toBe(true);
  });

  test('postListGridAndCarousel', async ({ page, backend }) => {
    const eight = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => summary(id));
    backend.answers['/api/listings'] = ok(listing(eight, 3));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // Without tools, the list ignores the page address and has no form and no pages.
    await page.goto(`${path}.html?q=x&page=2`);
    const [grid, carousel] = [list(page).nth(0), list(page).nth(1)];
    await expect(grid).toHaveAttribute('data-display', 'grid');
    await expect(carousel).toHaveAttribute('data-display', 'carousel');
    await expect(grid.locator('.bn-card')).toHaveCount(8);
    await expect(carousel.locator('.bn-card')).toHaveCount(8);
    await expect(page.locator('.bn-tools')).toHaveCount(0);
    await expect(page.locator('[data-bn-pager]').first()).toBeHidden();
    expect(backend.calls.filter((url) => !url.searchParams.has('tagCode')).map(query).sort())
        .toEqual([[['size', '10']], [['size', '12']], [['size', '4']]]);

    const rows = (root: Locator) => root.locator('.bn-card').evaluateAll((all) =>
        all.map((card) => Math.round(card.getBoundingClientRect().top)));
    const gridRows = await rows(grid);
    expect(new Set(gridRows.slice(0, 5)).size).toBe(1);
    expect(gridRows[5]).toBeGreaterThan(gridRows[0]);
    await expect(grid.getByRole('button', { name: 'Next posts' })).toHaveCount(0);

    expect(new Set(await rows(carousel)).size).toBe(1);
    const scrolled = () => carousel.locator('.bn-cards').evaluate((row) => row.scrollLeft);
    expect(await scrolled()).toBe(0);
    await carousel.getByRole('button', { name: 'Next posts' }).click();
    await expect.poll(scrolled).toBeGreaterThan(0);
    await carousel.getByRole('button', { name: 'Previous posts' }).click();
    await expect.poll(scrolled).toBe(0);
  });

  test('rowsAndColumnsOnDesktopAndMobile', async ({ page, backend }) => {
    const eight = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => summary(id));
    backend.answers['/api/listings'] = ok(listing(eight));
    // The rows and columns of the cards that a visitor sees.
    const shape = (root: Locator) => root.locator('.bn-card:visible').evaluateAll((all) => {
      const boxes = all.map((card) => card.getBoundingClientRect());
      const count = (values: number[]) => new Set(values.map(Math.round)).size;
      return [all.length, count(boxes.map((box) => box.left)), count(boxes.map((box) => box.top))];
    });
    const [grid, small] = [list(page).nth(0), list(page).nth(2)];
    // Cards, columns, rows.
    for (const [width, gridShape, smallShape] of [
      [1280, [8, 5, 2], [3, 3, 1]],
      [768, [8, 3, 3], [3, 3, 1]],
      [375, [8, 2, 4], [4, 1, 4]],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${path}.html`);
      await expect(small.locator('.bn-card')).toHaveCount(8);
      await expect(grid.locator('.bn-card')).toHaveCount(8);
      expect(await shape(grid), `grid at ${width}`).toEqual(gridShape);
      expect(await shape(small), `small grid at ${width}`).toEqual(smallShape);
    }
  });

  test('tagsAndPriorityChooseThePosts', async ({ page }) => {
    const calls: string[] = [];
    let othersFail = false;
    let tagged: object = { json: listing([summary(5, { tags: [FEATURED, GIFT], outOfStock: true })]) };
    await page.route((url) => url.pathname === '/api/listings', (route) => {
      const { searchParams } = new URL(route.request().url());
      const headers = { 'access-control-allow-origin': '*' };
      if (searchParams.has('tagCode')) {
        calls.push(searchParams.toString());
        return route.fulfill({ headers, ...tagged });
      }
      return route.fulfill({ headers, status: othersFail ? 500 : 200, json: listing([
        summary(5), summary(8), summary(7, { outOfStock: true }), summary(6), summary(4), summary(3),
      ]) });
    });
    const titles = (index: number) => list(page).nth(index).locator('[data-field="title"]');
    await page.goto(`${path}.html`);
    // The post with the tag, then others: none two times, none out of stock, not more than four.
    await expect(titles(3)).toHaveText(['Nest post 5', 'Nest post 8', 'Nest post 6', 'Nest post 4']);
    await expect(titles(4)).toHaveText(['Nest post 5']);
    expect(calls.sort()).toEqual([
      'size=4&tagCode=FEATURED%2CGIFT&sort=PRIORITY', 'size=4&tagCode=GIFT&sort=NEWEST']);

    // Without the other posts, the post with the tag still shows.
    othersFail = true;
    await page.reload();
    await expect(titles(3)).toHaveText(['Nest post 5']);

    // An admin removed the tag: the list has the other posts, or says that it is empty.
    tagged = { status: 404, json: { code: 'TAG-001' } };
    await page.reload();
    await expect(list(page).nth(3)).toHaveAttribute('data-state', 'error');
    othersFail = false;
    await page.reload();
    await expect(titles(3)).toHaveText(['Nest post 5', 'Nest post 8', 'Nest post 6', 'Nest post 4']);
    await expect(list(page).nth(4)).toHaveAttribute('data-state', 'empty');
  });

  test('buttonTextAndLink', async ({ page }) => {
    await page.goto(`${path}.html`);
    const button = (index: number) => list(page).nth(index).locator('.bn-all');
    await expect(button(0)).toHaveText('See all posts');
    await expect(button(0)).toHaveAttribute('href', en('posts'));
    await expect(button(1)).toHaveCount(0);
    await expect(button(2)).toHaveText('More nests');
    await expect(button(2)).toHaveAttribute('href', en('store'));
  });

  test('titleHasStylesAndLink', async ({ page }) => {
    await page.goto(`${path}.html`);
    const plain = page.getByRole('heading', { level: 2, name: 'Plain title' });
    await expect(plain).toHaveCSS('font-size', '24px');
    await expect(plain).toHaveCSS('color', 'rgb(31, 26, 20)');
    // More than a color does not get into the style of the page.
    const unsafe = page.getByRole('heading', { name: 'Unsafe color' });
    await expect(unsafe).toHaveCSS('color', 'rgb(31, 26, 20)');
    await expect(unsafe.locator('xpath=ancestor::div[@style]')).not.toHaveCSS('position', 'fixed');
    await expect(plain.getByRole('link')).toHaveCount(0);
    const styled = page.getByRole('heading', { level: 3, name: 'Styled title' });
    await expect(styled).toHaveCSS('font-size', '40px');
    await expect(styled).toHaveCSS('font-family', /Times New Roman/);
    const link = styled.getByRole('link');
    await expect(link).toHaveCSS('color', 'rgb(30, 86, 49)');
    await expect(link).toHaveAttribute('href', en('posts'));
  });

  test('bannerControlsNeedTwoBannersAndCoverNoText', async ({ page, backend }) => {
    backend.answers['/api/listings'] = ok(listing([summary(1)]));
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${path}.html`);
      const [one, two] = [page.locator('.cmp-carousel').nth(0), page.locator('.cmp-carousel').nth(1)];
      await expect(one.locator('.cmp-teaser__title')).toBeVisible();
      await expect(one.locator('button:visible, [role="tab"]:visible')).toHaveCount(0);

      await expect(two.locator('.cmp-carousel__item:visible')).toHaveCount(1);
      await expect(two.locator('[role="tab"]:visible')).toHaveCount(2);
      await expect(two.getByRole('button', { name: 'Pause' })).toBeVisible();
      await expect(two.locator('button:visible')).toHaveCount(3);
      const covered = await two.evaluate((root) => {
        const text = root.querySelectorAll('.cmp-carousel__item--active .cmp-teaser__title, '
            + '.cmp-carousel__item--active .cmp-teaser__action-link');
        const controls = [...root.querySelectorAll('button, [role="tab"]')]
          .filter((control) => (control as HTMLElement).offsetParent);
        const boxes = [...controls, ...text].map((part) => part.getBoundingClientRect());
        return boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) =>
            a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length;
      });
      expect(covered, `controls over text at ${width} pixels`).toBe(0);
    }
  });
});

test('listFiltersAndSortReachTheApi', async ({ page, backend }) => {
  await page.goto(en('posts'));
  await expect(cards(page)).toHaveCount(2);
  // The list, not the suggestions of the search field.
  const apiCalls = () => backend.calls.filter(
      (url) => url.pathname === '/api/listings' && url.searchParams.has('page'));
  expect(query(apiCalls()[0])).toEqual([['page', '0'], ['size', '20']]);

  // Empty form fields are in the page address, but not in the API call.
  await page.getByLabel('Sort by').selectOption('PRICE_ASC');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL(/sort=PRICE_ASC/);
  await expect(cards(page)).toHaveCount(2);
  expect(query(apiCalls()[1]))
      .toEqual([['page', '0'], ['size', '20'], ['sort', 'PRICE_ASC']]);

  await page.getByLabel('Search posts').fill('to yen');
  await page.getByLabel('Product type').selectOption('CLEANED_NEST');
  await page.getByLabel('Province').selectOption({ label: 'Tỉnh Khánh Hòa' });
  await page.getByLabel('Sort by').selectOption('PRICE_DESC');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL(/q=to\+yen/);
  await expect(cards(page)).toHaveCount(2);
  expect(query(apiCalls()[2])).toEqual([
    ['page', '0'], ['productCode', 'CLEANED_NEST'], ['provinceCode', '56'], ['q', 'to yen'],
    ['size', '20'], ['sort', 'PRICE_DESC'],
  ]);
});

test('addressKeepsFilters', async ({ page, backend }) => {
  const address =
      `${en('posts')}?q=to+yen&productCode=RAW_NEST&provinceCode=56&sort=PRICE_ASC&page=2`;
  await page.goto(address);
  const expectForm = async () => {
    await expect(page.getByLabel('Search posts')).toHaveValue('to yen');
    await expect(page.getByLabel('Product type')).toHaveValue('RAW_NEST');
    await expect(page.getByLabel('Province').locator('option:checked'))
        .toHaveText('Tỉnh Khánh Hòa');
    await expect(page.getByLabel('Sort by')).toHaveValue('PRICE_ASC');
  };
  await expectForm();
  const call = backend.calls.find((url) => url.pathname === '/api/listings')!;
  expect(query(call)).toEqual([
    ['page', '1'], ['productCode', 'RAW_NEST'], ['provinceCode', '56'], ['q', 'to yen'],
    ['size', '20'], ['sort', 'PRICE_ASC'],
  ]);
  await cards(page).first().getByRole('link').click();
  await expect(h1(page)).toHaveText('Khanh Hoa raw nest');
  await page.goBack();
  await expect(page).toHaveURL(address);
  await expectForm();
});

test('pagesWork', async ({ page, backend }) => {
  backend.answers['/api/listings'] = ok(listing([summary(12)], 3));
  const last = () => query(backend.calls.filter((url) => url.pathname === '/api/listings').pop()!);
  const pager = page.locator('[data-bn-pager]');
  const previous = pager.getByRole('link', { name: 'Previous page' });
  const next = pager.getByRole('link', { name: 'Next page' });

  // A wrong page value means page 1.
  await page.goto(`${en('posts')}?sort=PRICE_ASC&page=abc`);
  await expect(pager).toContainText('Page 1 of 3');
  await expect(previous).toBeHidden();
  expect(last()).toEqual([['page', '0'], ['size', '20'], ['sort', 'PRICE_ASC']]);
  await next.click();
  await expect(page).toHaveURL(`${en('posts')}?sort=PRICE_ASC&page=2`);
  await expect(pager).toContainText('Page 2 of 3');
  expect(last()).toEqual([['page', '1'], ['size', '20'], ['sort', 'PRICE_ASC']]);
  await next.click();
  await expect(pager).toContainText('Page 3 of 3');
  await expect(next).toBeHidden();
  await previous.click();
  await expect(page).toHaveURL(`${en('posts')}?sort=PRICE_ASC&page=2`);
});

test('postDetailShowsAllFields', async ({ page }) => {
  for (const [url, labels, type, storeLink, about, storeUrl] of [
    [en('post'), ['Price', 'Product type', 'Quantity', 'Seller'], 'Raw nest', 'View store',
      'Description', en('store')],
    [vi('post'), ['Giá', 'Loại yến', 'Số lượng', 'Người bán'], 'Yến thô', 'Xem cửa hàng',
      'Mô tả', vi('store')],
  ] as const) {
    await page.goto(`${url}?id=12`);
    await expect(h1(page)).toHaveText('Khanh Hoa raw nest');
    await expect(page).toHaveTitle('Khanh Hoa raw nest');
    const detail = page.locator('.bn-postdetail');
    await expect(detail.locator('dt')).toHaveText([...labels]);
    await expect(facts(detail, 'price')).toHaveText('2.500.000 ₫ / 100 g');
    await expect(facts(detail, 'type')).toHaveText(type);
    await expect(facts(detail, 'quantity')).toHaveText('1.5 kg');
    await expect(facts(detail, 'seller')).toHaveText(seller.name);
    await expect(facts(detail, 'place')).toHaveText(PLACE);
    await expect(detail.getByRole('link', { name: storeLink }))
        .toHaveAttribute('href', `${storeUrl}?id=3`);
    await expect(detail.getByRole('heading', { level: 2 })).toHaveText(about);
    await expect(facts(detail, 'description')).toHaveText('First line.\nSecond line.',
        { useInnerText: true });
    await expect(detail.locator('img'))
        .toHaveAttribute('src', 'https://images.example.test/nest.png');
  }
});

test('outOfStockIsMarked', async ({ page, backend }) => {
  backend.answers['/api/listings'] =
      ok(listing([summary(12, { outOfStock: true }), summary(11)]));
  backend.answers['/api/listings/12'] =
      ok(post({}, { outOfStock: true, productCode: 'CLEANED_NEST' }));
  await page.goto(en('posts'));
  await expect(facts(cards(page).first(), 'out')).toHaveText('Out of stock');
  await expect(facts(cards(page).first(), 'out')).toBeVisible();
  await expect(facts(cards(page).nth(1), 'out')).toBeHidden();
  await cards(page).first().getByRole('link').click();
  await expect(page.locator('.bn-postdetail [data-field="out"]')).toBeVisible();
  await expect(page.locator('.bn-postdetail [data-field="type"]')).toHaveText('Cleaned nest');
});

test('switchedOffPostIsNotForSale', async ({ page, backend }) => {
  const detail = page.locator('.bn-postdetail');
  await page.goto(`${en('post')}?id=12`);
  await expect(facts(detail, 'quantity')).toBeVisible();
  await expect(facts(detail, 'off')).toBeHidden();
  backend.answers['/api/listings/12'] = ok(post({ active: false }, { outOfStock: true }));
  for (const [url, text] of [[en('post'), 'No longer for sale'], [vi('post'), 'Không còn bán']]) {
    await page.goto(`${url}?id=12`);
    await expect(facts(detail, 'off')).toHaveText(text);
    await expect(facts(detail, 'off')).toBeVisible();
    await expect(facts(detail, 'price')).toBeVisible();
    await expect(facts(detail, 'quantity')).toBeHidden();
    await expect(facts(detail, 'out')).toBeHidden();
  }
});

test('tagsShowOnCardsAndDetail', async ({ page, backend }) => {
  const third = { code: 'X', nameVi: '<b>Ba</b>', nameEn: '<b>Three</b>', special: false };
  backend.answers['/api/listings'] = ok(listing([
    summary(12, { tags: [FEATURED, GIFT, third] }), summary(11)]));
  backend.answers['/api/listings/12'] = ok(post({ tags: [FEATURED, GIFT, third] }));
  const tags = (root: Locator) => root.locator('.bn-tag:visible');
  await page.goto(en('posts'));
  await expect(tags(cards(page).first())).toHaveText(['Featured', 'Gift']);
  await expect(facts(cards(page).nth(1), 'tags')).toBeHidden();
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(tags(cards(page).first())).toHaveText(['Featured']);
  await page.goto(`${vi('post')}?id=12`);
  await expect(tags(page.locator('.bn-postdetail'))).toHaveText(['Nổi bật', 'Quà biếu', '<b>Ba</b>']);
});

test('storeShowsSellerAndPosts', async ({ page, backend }) => {
  for (const [url, labels, joined] of [
    [en('store'), ['Joined', 'Posts'], 'March 5, 2026'],
    [vi('store'), ['Tham gia', 'Số tin đăng'], '5 tháng 3, 2026'],
  ] as const) {
    backend.calls.length = 0;
    await page.goto(`${url}?id=3`);
    await expect(h1(page)).toHaveText(seller.name);
    await expect(page).toHaveTitle(seller.name);
    const header = page.locator('[data-bn-store]');
    await expect(header.locator('dt')).toHaveText([...labels]);
    await expect(facts(header, 'place')).toHaveText(PLACE);
    await expect(facts(header, 'joined')).toHaveText(joined);
    await expect(facts(header, 'count')).toHaveText('7');
    await expect(cards(page)).toHaveCount(1);
    // The tools of a store have no search and no province.
    await expect(page.locator('.bn-tools select')).toHaveCount(2);
    await expect(page.locator('.bn-tools input[type="search"]')).toHaveCount(0);
    expect(backend.calls.map(query)).toEqual([[['page', '0'], ['size', '20']]]);
  }
  await page.locator('select[name="productCode"]').selectOption('RAW_NEST');
  await page.locator('.bn-tools button').click();
  await expect(page).toHaveURL(/store\.html\?id=3&productCode=RAW_NEST/);
  await expect(cards(page)).toHaveCount(1);
  expect(query(backend.calls[backend.calls.length - 1])).toEqual(
      [['page', '0'], ['productCode', 'RAW_NEST'], ['size', '20'], ['sort', 'NEWEST']]);
});

test('emptyNotFoundInvalidAndErrorStates', async ({ page, backend }) => {
  const status = page.locator('.bn-status');
  const retry = status.getByRole('button');
  const expectState = async (root: string, state: string, text: string) => {
    await expect(page.locator(root)).toHaveAttribute('data-state', state);
    await expect(status.locator(`[data-bn-message="${state}"]`)).toContainText(text);
    await expect(status.locator('[data-bn-message]:visible')).toHaveCount(1);
    await expect(cards(page)).toHaveCount(0);
  };
  for (const [url, empty, gone, invalid, error, again] of [
    [en, 'No posts found.', 'This page does not exist or is no longer available.',
      'The search or the filter is not valid.',
      'The posts are not available now. Try again later.', 'Try again'],
    [vi, 'Không tìm thấy tin đăng nào.', 'Trang này không tồn tại hoặc không còn nữa.',
      'Nội dung tìm kiếm hoặc bộ lọc không hợp lệ.',
      'Hiện không tải được tin đăng. Vui lòng thử lại sau.', 'Thử lại'],
  ] as const) {
    backend.answers['/api/listings'] = ok(listing([]));
    await page.goto(url('posts'));
    await expectState('.bn-postlist', 'empty', empty);

    backend.answers['/api/listings/12'] = failure(404);
    await page.goto(`${url('post')}?id=12`);
    await expectState('.bn-postdetail', 'notfound', gone);
    backend.answers['/api/stores/3'] = failure(404);
    await page.goto(`${url('store')}?id=3`);
    await expectState('.bn-postlist', 'notfound', gone);

    backend.answers['/api/listings'] = failure(400);
    await page.goto(`${url('posts')}?sort=X`);
    await expectState('.bn-postlist', 'invalid', invalid);
    await expect(status.getByRole('link')).toHaveAttribute('href', url('posts'));
    backend.answers['/api/stores/3'] = failure(400);
    await page.goto(`${url('store')}?id=3`);
    await expectState('.bn-postlist', 'invalid', invalid);
    await expect(status.getByRole('link'))
        .toHaveAttribute('href', new RegExp(`${url('store')}\\?id=3$`));

    for (const answer of [failure(500), 'fail'] as const) {
      backend.answers['/api/listings'] = answer;
      await page.goto(url('posts'));
      await expectState('.bn-postlist', 'error', error);
      await expect(retry).toHaveText(again);
    }
  }
  // Without the province list, the field goes away and an active filter stays.
  backend.answers['/api/locations/provinces'] = failure(500);
  backend.answers['/api/listings'] = ok(listing([summary(12)]));
  await page.goto(`${en('posts')}?provinceCode=56`);
  await expect(page.locator('input[type="hidden"][name="provinceCode"]')).toHaveValue('56');
  await expect(page.locator('select[name="provinceCode"]')).toBeHidden();
  await expect(cards(page)).toHaveCount(1);
});

test('tryAgainLoadsThePosts', async ({ page, backend }) => {
  backend.answers['/api/listings'] = failure(500);
  await page.goto(`${en('posts')}?q=yen`);
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeVisible();
  backend.answers['/api/listings'] = ok(listing([summary(12)]));
  await retry.click();
  await expect(cards(page)).toHaveCount(1);
  await expect(retry).toBeHidden();
  await expect(page.locator('.bn-status')).toBeFocused();
  const sent = backend.calls.filter((url) => url.pathname === '/api/listings');
  expect(sent.map(String)).toEqual([String(sent[0]), String(sent[0])]);
});

test('sellerTextIsNeverHtml', async ({ page, backend }) => {
  const attack = '<img src="x" onerror="window.injected=true">';
  const bad = { ...seller, name: `Shop ${attack}` };
  backend.answers['/api/listings'] = ok(listing([summary(12, { title: attack, seller: bad })]));
  backend.answers['/api/listings/12'] =
      ok(post({ title: attack, description: attack, seller: bad }));
  backend.answers['/api/stores/3'] = ok({ ...store([]), seller: { ...store([]).seller, ...bad } });
  const expectNoHtml = async () => {
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(await page.evaluate(() => 'injected' in window)).toBe(false);
  };

  await page.goto(en('posts'));
  await expect(facts(cards(page), 'title')).toHaveText(attack);
  await expect(facts(cards(page), 'seller')).toHaveText(bad.name);
  await expectNoHtml();

  await page.goto(`${en('post')}?id=12`);
  await expect(h1(page)).toHaveText(attack);
  await expect(page.locator('[data-field="description"]')).toHaveText(attack);
  await expect(page.locator('[data-field="seller"]')).toHaveText(bad.name);
  await expectNoHtml();

  await page.goto(`${en('store')}?id=3`);
  await expect(h1(page)).toHaveText(bad.name);
  await expectNoHtml();
});

test('badIdSendsNoRequest', async ({ page, backend }) => {
  for (const name of ['post', 'store']) {
    for (const search of ['', '?id=abc', '?id=-1', '?id=12%2F..%2F3', `?id=${'1'.repeat(19)}`]) {
      await page.goto(en(name) + search, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-bn-message="notfound"]')).toBeVisible();
    }
  }
  expect(backend.calls.map(String)).toEqual([]);
});

test('navigationOnCustomerSiteOnly', async ({ page }) => {
  const menu = page.locator('nav.bn-nav');
  const current = menu.locator('[aria-current="page"]');
  for (const [url, label, names, posts] of [
    [`${ROOT}/en.html`, 'Main menu', ['Home', 'All posts', 'Raw nest', 'Cleaned nest'],
      en('posts')],
    [`${ROOT}/vi.html`, 'Menu chính',
      ['Trang chủ', 'Tất cả tin đăng', 'Yến thô', 'Yến tinh chế'], vi('posts')],
  ] as const) {
    await page.goto(url);
    await expect(menu).toHaveAttribute('aria-label', label);
    await expect(menu.getByRole('link')).toHaveText([...names]);
    await expect(current).toHaveText(names[0]);
    for (const [index, search] of
      [[1, ''], [2, '?productCode=RAW_NEST'], [3, '?productCode=CLEANED_NEST']] as const) {
      await menu.getByRole('link', { name: names[index] }).click();
      await expect(page).toHaveURL(posts + search);
      await expect(current).toHaveText(names[index]);
    }
  }
  for (const portal of ['birdnest-seller-portal', 'birdnest-admin-portal']) {
    await page.goto(`/content/${portal}/en.html`);
    await expect(page.locator('.bn-brand')).toBeVisible();
    await expect(menu).toHaveCount(0);
  }
});

test('pagesWorkAt375Pixels', async ({ page, backend }) => {
  const long = 'Yen'.repeat(40);
  const wide = { ...seller, name: long };
  const item = summary(12, { title: long, seller: wide, outOfStock: true });
  backend.answers['/api/listings'] = ok(listing([item, summary(11)], 3));
  backend.answers['/api/listings/12'] = ok(post({ title: long, description: long, seller: wide }));
  backend.answers['/api/stores/3'] =
      ok({ ...store([item]), seller: { ...store([]).seller, ...wide } });
  await page.setViewportSize({ width: 375, height: 700 });
  for (const lang of [en, vi]) {
    const home = lang('x').replace('/x.html', '.html');
    for (const url of [home, `${lang('posts')}?page=2`, `${lang('post')}?id=12`,
      `${lang('store')}?id=3`]) {
      await page.goto(url);
      await expect(page.locator('[data-bn]')).toHaveAttribute('data-state', 'ready');
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url)
          .toBeLessThanOrEqual(375);
    }
  }
});

test('searchAndOpenPostWithKeyboard', async ({ page }) => {
  const tabTo = async (target: Locator) => {
    await expect(target).toBeVisible();
    for (let i = 0; i < 40; i++) {
      if (await target.evaluate((element) => element === document.activeElement)) {
        break;
      }
      await page.keyboard.press('Tab');
    }
    await expect(target).toBeFocused();
  };
  await page.goto(`${ROOT}/en.html`);
  await tabTo(page.getByRole('search').getByRole('combobox'));
  await page.keyboard.type('yen');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${en('posts')}?q=yen`);
  await tabTo(cards(page).first().getByRole('link'));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`${en('post')}?id=12`);
  await expect(h1(page)).toHaveText('Khanh Hoa raw nest');
});

test.describe('search suggestions', () => {
  const field = (page: Page) => page.getByRole('combobox', { name: 'Search posts' });
  // Not the options of the filters.
  const options = (page: Page) => page.getByRole('listbox').getByRole('option');

  test('matchingPostsShowWhileTyping', async ({ page, backend }) => {
    const danger = '<img src=x onerror=alert(1)>';
    await page.goto(`${ROOT}/en.html`);
    await expect(cards(page)).toHaveCount(2);
    backend.calls.length = 0;
    backend.answers['/api/listings'] = ok(listing([summary(12), summary(11, { title: danger })]));
    await field(page).pressSequentially('y');
    await field(page).pressSequentially('en to', { delay: 20 });
    await expect(options(page)).toHaveText(
        ['Nest post 121.200.000 ₫ / 100 g', `${danger}1.200.000 ₫ / 100 g`]);
    await expect(page.locator('.bn-suggest img')).toHaveCount(0);
    await expect(page.getByText('Matching posts')).toBeVisible();
    await expect(page.getByRole('listbox', { name: 'Matching posts' })).toBeVisible();
    await expect(page.locator('.bn-suggest-status')).toHaveText('Suggestions: 2');
    // One call after the pause, not one for each letter.
    expect(backend.calls.map(query)).toEqual([[['q', 'yen to'], ['size', '5']]]);

    await field(page).press('Escape');
    await expect(options(page)).toHaveCount(0);
    await expect(field(page)).toHaveValue('yen to');
    const said = page.locator('.bn-suggest-status');
    await expect(said).toBeEmpty();

    const found = backend.answers['/api/listings'];
    backend.answers['/api/listings'] = ok(listing([]));
    await field(page).fill('none');
    await expect(said).toHaveText('Suggestions: 0');
    await expect(page.locator('.bn-suggest')).toBeHidden();
    backend.answers['/api/listings'] = found;
    await field(page).fill('yen to');
    await expect(options(page)).toHaveCount(2);
    await field(page).click();
    await options(page).first().click();
    await expect(page).toHaveURL(`${en('post')}?id=12`);
  });

  test('keyboardChoosesASuggestion', async ({ page, backend }) => {
    backend.answers['/api/listings/11'] = ok(post());
    await page.goto(`${ROOT}/vi.html`);
    const search = page.getByRole('combobox', { name: 'Tìm tin đăng' });
    await search.pressSequentially('yen');
    await expect(options(page)).toHaveCount(2);
    await expect(search).toHaveAttribute('aria-expanded', 'true');
    await search.press('ArrowDown');
    await search.press('ArrowDown');
    await expect(options(page).nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(search).toHaveAttribute('aria-activedescendant',
        (await options(page).nth(1).getAttribute('id'))!);
    await search.press('Enter');
    await expect(page).toHaveURL(`${vi('post')}?id=11`);

    // More text after a choice: Enter searches for the text.
    await page.goto(`${ROOT}/vi.html`);
    await search.pressSequentially('yen');
    await expect(options(page)).toHaveCount(2);
    await search.press('ArrowDown');
    await search.press('x');
    await search.press('Enter');
    await expect(page).toHaveURL(`${vi('posts')}?q=yenx`);
  });

  test('recentSearchesOfThisBrowser', async ({ page }) => {
    await page.goto(`${ROOT}/en.html`);
    await field(page).click();
    await expect(options(page)).toHaveCount(0);
    for (const text of ['one', 'two', 'three', 'four', 'five', 'six', 'two']) {
      await field(page).fill(text);
      await field(page).press('Enter');
      await expect(page).toHaveURL(`${en('posts')}?q=${text}&productCode=&provinceCode=&sort=NEWEST`
          .replace(text === 'one' ? /&.*/ : /$^/, ''));
    }
    // The newest first, each one time, at most five.
    await page.goto(`${en('posts')}?productCode=RAW_NEST`);
    await field(page).click();
    await expect(options(page)).toHaveText(['two', 'six', 'five', 'four', 'three']);
    await expect(page.getByRole('listbox', { name: 'Recent searches' })).toBeVisible();
    await expect(page.locator('.bn-suggest-status')).toHaveText('Suggestions: 5');
    // The filters stay.
    await options(page).nth(1).click();
    await expect(page).toHaveURL(/[?&]q=six&productCode=RAW_NEST&/);

    await field(page).fill('');
    await page.getByRole('button', { name: 'Clear recent searches' }).click();
    await expect(options(page)).toHaveCount(0);
    await page.goto(`${ROOT}/en.html`);
    await field(page).click();
    await expect(page.locator('.bn-suggest')).toBeHidden();
  });

  test('searchWorksWithoutSuggestionsAndStorage', async ({ page, backend }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get: () => { throw new Error('blocked'); },
    }));
    await page.goto(`${ROOT}/en.html`);
    await expect(cards(page)).toHaveCount(2);
    backend.answers['/api/listings'] = failure(500);
    const answered = page.waitForResponse(/q=yen/);
    await field(page).pressSequentially('yen');
    await answered;
    await expect(page.locator('.bn-suggest')).toBeHidden();
    await expect(page.locator('.bn-suggest-status')).toBeEmpty();
    await field(page).press('Enter');
    await expect(page).toHaveURL(`${en('posts')}?q=yen`);
  });
});
