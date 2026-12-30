// JavaScript of the customer site: fills the post components with the data of the backend.
import { initPostDetail } from './postdetail';
import { initPostList } from './postlist';
import { initSearch } from './search';

const api = document.querySelector<HTMLElement>('main[data-api-url]')?.dataset.apiUrl;
if (api !== undefined) {
  document.querySelectorAll<HTMLElement>('[data-bn="postlist"]')
    .forEach((root) => initPostList(root, api));
  document.querySelectorAll<HTMLElement>('[data-bn="postdetail"]')
    .forEach((root) => initPostDetail(root, api));
  document.querySelectorAll<HTMLElement>('[data-bn-search]')
    .forEach((root, index) => initSearch(root, api, index));
}

// On the post list page with a product type filter, the navigation marks that type.
const all = document.querySelector('[data-bn-nav="all"][aria-current="page"]');
const type = new URLSearchParams(location.search).get('productCode');
const filtered = type === 'RAW_NEST' || type === 'CLEANED_NEST'
  ? document.querySelector(`[data-bn-nav="${type}"]`) : null;
if (all && filtered) {
  all.removeAttribute('aria-current');
  filtered.setAttribute('aria-current', 'page');
}
