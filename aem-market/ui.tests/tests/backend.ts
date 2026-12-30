// A fixed backend for the tests of the customer site, so they need no running backend.
import { test as base, expect } from '@playwright/test';

/** The default of the OSGi setting that AEM writes into each page. */
export const BACKEND = 'http://localhost:8080';

const IMAGES = 'https://images.example.test';
const PIXEL = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64');

export const seller = {
  id: 3,
  name: 'An Nest Shop',
  province: { code: '56', name: 'Tỉnh Khánh Hòa' },
  commune: { code: '22333', name: 'Phường Nha Trang' },
};

export const FEATURED = { code: 'FEATURED', nameVi: 'Nổi bật', nameEn: 'Featured', special: true };
export const GIFT = { code: 'GIFT', nameVi: 'Quà biếu', nameEn: 'Gift', special: false };

export function summary(id: number, more: object = {}) {
  return {
    id,
    title: `Nest post ${id}`,
    priceFrom: 1200000,
    priceTo: 1500000,
    outOfStock: false,
    images: [] as string[],
    seller,
    tags: [] as object[],
    ...more,
  };
}

export function listing(items: object[], totalPages = items.length ? 1 : 0) {
  return { items, page: 0, size: 20, totalElements: items.length, totalPages };
}

export function store(items: object[]) {
  return {
    // 01:00 on 5 March in Vietnam.
    seller: { ...seller, joinedAt: '2026-03-04T18:00:00Z', listingCount: 7 },
    listings: listing(items),
  };
}

export function post(more: object = {}, line: object = {}) {
  return {
    id: 12,
    title: 'Khanh Hoa raw nest',
    description: 'First line.\nSecond line.',
    active: true,
    lines: [{
      productCode: 'RAW_NEST',
      pricePer100g: 2500000,
      quantity: { grams: 1500, text: '1.5 kg' },
      outOfStock: false,
      ...line,
    }],
    images: [`${IMAGES}/nest.png`],
    seller,
    tags: [FEATURED, GIFT],
    ...more,
  };
}

/** A body with status 200, or a status with a body, or a network failure. */
type Answer = { body: unknown; status?: number } | 'fail';

export const ok = (body: unknown): Answer => ({ body });
export const failure = (status: number): Answer => ({ status, body: { code: 'X' } });

export interface Backend {
  /** By API path. A test changes an entry before it opens a page. */
  answers: Record<string, Answer>;
  /** Each API call, in order. */
  calls: URL[];
}

/** The query of a call as pairs, so that an empty or a double parameter cannot hide. */
export const query = (url: URL) => [...url.searchParams].sort();

export const test = base.extend<{ backend: Backend }>({
  // Automatic: each test of a file that uses this "test" gets the fixed answers.
  backend: [async ({ context }, use) => {
    const backend: Backend = {
      answers: {
        '/api/listings': ok(listing([summary(12), summary(11)])),
        '/api/listings/12': ok(post()),
        '/api/stores/3': ok(store([summary(12)])),
        '/api/locations/provinces': ok([
          { code: '01', name: 'Thành phố Hà Nội' },
          { code: '56', name: 'Tỉnh Khánh Hòa' },
        ]),
      },
      calls: [],
    };
    const unexpected: string[] = [];
    await context.route((url) => url.origin === IMAGES, (route) =>
        route.fulfill({ contentType: 'image/png', body: PIXEL }));
    await context.route((url) => url.origin === BACKEND, async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const answer = request.method() === 'GET' ? backend.answers[url.pathname] : undefined;
      if (answer === undefined) {
        unexpected.push(`${request.method()} ${url}`);
        return route.abort();
      }
      backend.calls.push(url);
      if (answer === 'fail') {
        return route.abort();
      }
      return route.fulfill({
        status: answer.status ?? 200,
        headers: { 'access-control-allow-origin': '*' },
        json: answer.body,
      });
    });
    await use(backend);
    expect(unexpected, 'unexpected API calls').toEqual([]);
  }, { auto: true }],
});
