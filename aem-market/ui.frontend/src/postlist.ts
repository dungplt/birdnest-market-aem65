import { ApiError, getJson } from '../../../aem-common/ui.frontend/src/shared/api';
import { formatDate, formatPrice } from '../../../aem-common/ui.frontend/src/shared/format';
import {
  field, load, pageId, place, Seller, setState, setTitle, showPhoto, showTags, Tag,
} from './common';

interface Summary {
  id: number;
  title: string;
  priceFrom: number;
  outOfStock: boolean;
  images: string[];
  seller: Seller;
  tags: Tag[];
}

/** More tags do not fit on a card. The backend puts the special tags first. */
const MAX_CARD_TAGS = 2;

interface Listings {
  items: Summary[];
  totalPages: number;
}

interface Store {
  seller: Seller & { joinedAt: string; listingCount: number };
  listings: Listings;
}

/** Shows one list of posts. With tools, it reads the page address: one such list on a page. */
export function initPostList(root: HTMLElement, api: string): void {
  const { size, source, postUrl } = root.dataset;
  const tools = root.dataset.tools === 'true';
  const store = source === 'store';
  const address = new URLSearchParams(location.search);
  const requested = Number(/^[0-9]{1,9}$/.exec(address.get('page') ?? '')?.[0] ?? 1);
  const page = tools ? Math.max(requested, 1) : 1;
  const id = pageId();

  const form = root.querySelector('form');
  if (form) {
    fillForm(form, address);
  }
  initScrollButtons(root);
  if (store) {
    if (id === null) {
      setState(root, 'notfound');
      return;
    }
    const reset = root.querySelector<HTMLAnchorElement>('[data-bn-reset]')!;
    reset.search = `?id=${id}`;
  }
  const provinces = form?.querySelector<HTMLSelectElement>('select[name="provinceCode"]');
  if (provinces) {
    void fillProvinces(provinces, api);
  }

  const query = new URLSearchParams();
  if (tools) {
    const names = store ? ['productCode', 'sort'] : ['q', 'productCode', 'provinceCode', 'sort'];
    for (const name of names) {
      const value = address.get(name);
      if (value) {
        query.set(name, value);
      }
    }
    query.set('page', String(page - 1));
  }
  query.set('size', size!);
  const tags = store ? '' : root.dataset.tags;
  if (tags) {
    query.set('tagCode', tags);
  }
  const order = tools ? query.get('sort') ?? 'NEWEST' : root.dataset.order!;
  // Several tags without a sort give the order of the alphabet.
  if (!store && (tags || order === 'PRIORITY')) {
    query.set('sort', order);
  }
  const url = `${api}/api/${store ? `stores/${id}` : 'listings'}?${query}`;

  load(root, async () => {
    let listings: Listings;
    if (store) {
      const answer = await getJson<Store>(url);
      showStore(root, answer.seller);
      listings = answer.listings;
    } else {
      listings = tags ? await getTagged(url) : await getJson<Listings>(url);
      const missing = Number(size) - listings.items.length;
      if (tags && !tools && root.dataset.fill === 'true' && missing > 0) {
        const others = new URLSearchParams(query);
        others.delete('tagCode');
        const shown = new Set(listings.items.map((post) => post.id));
        try {
          listings.items.push(...(await getJson<Listings>(`${api}/api/listings?${others}`)).items
            .filter((post) => !shown.has(post.id) && !post.outOfStock)
            .slice(0, missing));
        } catch (error) {
          // The posts with the tags still show.
          if (!shown.size) {
            throw error;
          }
          console.warn('The other posts of this list did not load.');
        }
      }
    }
    showCards(root, listings.items, postUrl!);
    if (tools) {
      showPager(root, page, listings.totalPages);
    }
    return listings.items.length ? 'ready' : 'empty';
  });
}

/** The posts with the tags of the dialog. A tag that no longer exists must not break the page. */
async function getTagged(url: string): Promise<Listings> {
  try {
    return await getJson<Listings>(url);
  } catch (error) {
    if (error instanceof ApiError && error.code === 'TAG-001') {
      console.warn('A tag code in the dialog of this post list does not exist.');
      return { items: [], totalPages: 0 };
    }
    throw error;
  }
}

function fillForm(form: HTMLFormElement, address: URLSearchParams): void {
  form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input[name], select[name]')
    .forEach((control) => {
      const value = address.get(control.name);
      if (!value) {
        return;
      }
      if (control.name === 'provinceCode') {
        // Keeps the filter in the form while the province list loads.
        control.append(new Option(value, value));
        control.value = value;
      } else if (!(control instanceof HTMLSelectElement)
          || Array.from(control.options).some((option) => option.value === value)) {
        control.value = value;
      }
    });
}

async function fillProvinces(select: HTMLSelectElement, api: string): Promise<void> {
  const active = select.value;
  try {
    const provinces = await getJson<{ code: string; name: string }[]>(
      `${api}/api/locations/provinces`);
    select.length = 1;
    select.append(...provinces.map((province) => new Option(province.name, province.code)));
    select.value = active;
  } catch {
    // The other tools still work. An active filter stays in the form.
    if (active) {
      const hidden = document.createElement('input');
      hidden.type = 'hidden';
      hidden.name = select.name;
      hidden.value = active;
      select.form!.append(hidden);
    }
    const label = select.closest('label')!;
    label.hidden = true;
    select.disabled = true;
  }
}

function showStore(root: HTMLElement, seller: Store['seller']): void {
  const facts = root.querySelector<HTMLElement>('[data-bn-store]')!;
  field(facts, 'place').textContent = place(seller);
  field(facts, 'joined').textContent = formatDate(seller.joinedAt, document.documentElement.lang);
  field(facts, 'count').textContent = String(seller.listingCount);
  facts.hidden = false;
  setTitle(seller.name);
}

function showCards(root: HTMLElement, posts: Summary[], postUrl: string): void {
  const template = root.querySelector<HTMLTemplateElement>('template[data-bn-card]')!;
  const [desktop, mobile] = [Number(root.dataset.desktopPosts), Number(root.dataset.mobilePosts)];
  const cards = posts.map((post, index) => {
    const card = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
    card.querySelector('a')!.href = `${postUrl}?id=${post.id}`;
    showPhoto(field(card, 'photo'), post.images);
    field(card, 'title').textContent = post.title;
    showTags(field(card, 'tags'), post.tags.slice(0, MAX_CARD_TAGS));
    field(card, 'price').textContent = formatPrice(post.priceFrom);
    field(card, 'seller').textContent = post.seller.name;
    field(card, 'place').textContent = place(post.seller);
    field(card, 'out').hidden = !post.outOfStock;
    card.classList.toggle('bn-not-desktop', index >= desktop);
    card.classList.toggle('bn-not-mobile', index >= mobile);
    return card;
  });
  root.querySelector('.bn-cards')!.replaceChildren(...cards);
}

function showPager(root: HTMLElement, page: number, totalPages: number): void {
  const pager = root.querySelector<HTMLElement>('[data-bn-pager]')!;
  const link = (selector: string, target: number, shown: boolean) => {
    const anchor = pager.querySelector<HTMLAnchorElement>(selector)!;
    const address = new URLSearchParams(location.search);
    address.set('page', String(target));
    anchor.href = `?${address}`;
    anchor.hidden = !shown;
  };
  link('[data-bn-previous]', Math.min(page - 1, totalPages), page > 1);
  link('[data-bn-next]', page + 1, page < totalPages);
  const position = pager.querySelector<HTMLElement>('[data-bn-position]')!;
  position.textContent = position.dataset.text!
    .replace('{0}', String(page))
    .replace('{1}', String(totalPages));
  position.hidden = page > totalPages;
  pager.hidden = totalPages === 0 || (totalPages === 1 && page === 1);
}

function initScrollButtons(root: HTMLElement): void {
  const cards = root.querySelector<HTMLElement>('.bn-cards')!;
  root.querySelectorAll<HTMLButtonElement>('[data-bn-scroll]').forEach((button) => {
    button.addEventListener('click', () => {
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      cards.scrollBy({
        left: Number(button.dataset.bnScroll) * cards.clientWidth,
        behavior: smooth ? 'smooth' : 'auto',
      });
    });
  });
}
