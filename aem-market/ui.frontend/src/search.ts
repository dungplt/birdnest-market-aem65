import { getJson } from '../../../aem-common/ui.frontend/src/shared/api';
import { formatPrice } from '../../../aem-common/ui.frontend/src/shared/format';

const STORE_KEY = 'bn-searches';
const MAX_SEARCHES = 5;
const MAX_POSTS = 5;
const MIN_LETTERS = 2;
const TYPING_PAUSE_MS = 250;

interface Choice {
  text: string;
  detail?: string;
  choose: () => void;
}

/** The last searches of this browser, the newest first. */
function readSearches(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORE_KEY) ?? '[]');
    return Array.isArray(saved)
      ? saved.filter((text) => typeof text === 'string').slice(0, MAX_SEARCHES) : [];
  } catch {
    // A visitor can block the storage. The search works without it.
    return [];
  }
}

function saveSearches(searches: string[]): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(searches));
  } catch {
    // See readSearches.
  }
}

/** Adds matching posts and recent searches to one search field, as a combobox with a list. */
export function initSearch(root: HTMLElement, api: string, index: number): void {
  const input = root.querySelector('input')!;
  const panel = root.querySelector<HTMLElement>('[data-bn-suggest]')!;
  const list = panel.querySelector('ul')!;
  const status = root.querySelector<HTMLElement>('[role="status"]')!;
  const clear = panel.querySelector<HTMLButtonElement>('[data-bn-clear]')!;
  let choices: Choice[] = [];
  let active = -1;
  let timer = 0;
  // Each change gets a number, so that a late answer cannot replace a newer one.
  let change = 0;

  list.id = `bn-suggest-${index}`;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');

  const mark = (position: number) => {
    active = position;
    Array.from(list.children).forEach((option, i) =>
      option.setAttribute('aria-selected', String(i === active)));
    if (active < 0) {
      input.removeAttribute('aria-activedescendant');
    } else {
      input.setAttribute('aria-activedescendant', list.children[active].id);
      list.children[active].scrollIntoView({ block: 'nearest' });
    }
  };
  const announce = (count: number) => {
    status.textContent = status.dataset.text!.replace('{0}', String(count));
  };
  const show = (kind: 'posts' | 'recent', next: Choice[]) => {
    choices = next;
    list.replaceChildren(...choices.map((choice, i) => {
      const option = document.createElement('li');
      option.id = `${list.id}-${i}`;
      option.setAttribute('role', 'option');
      for (const text of [choice.text, choice.detail]) {
        if (text) {
          option.append(Object.assign(document.createElement('span'), { textContent: text }));
        }
      }
      option.addEventListener('click', choice.choose);
      return option;
    }));
    panel.querySelectorAll<HTMLElement>('[data-bn-suggest-title]').forEach((title) => {
      title.hidden = title.dataset.bnSuggestTitle !== kind;
      title.id = `${list.id}-${title.dataset.bnSuggestTitle}`;
    });
    list.setAttribute('aria-labelledby', `${list.id}-${kind}`);
    clear.hidden = kind !== 'recent';
    panel.hidden = choices.length === 0;
    input.setAttribute('aria-expanded', String(!panel.hidden));
    if (choices.length) {
      announce(choices.length);
    } else {
      status.textContent = '';
    }
    mark(-1);
  };
  const close = () => {
    change++;
    clearTimeout(timer);
    show('posts', []);
  };

  const showPosts = async (text: string) => {
    const current = change;
    let posts: { id: number; title: string; priceFrom: number }[] = [];
    let answered = true;
    try {
      const query = new URLSearchParams({ q: text, size: String(MAX_POSTS) });
      posts = (await getJson<{ items: typeof posts }>(`${api}/api/listings?${query}`)).items;
    } catch {
      // No suggestions. The search itself shows its own error.
      answered = false;
    }
    if (current === change) {
      show('posts', posts.map((post) => ({
        text: post.title,
        detail: formatPrice(post.priceFrom),
        choose: () => location.assign(`${root.dataset.postUrl}?id=${post.id}`),
      })));
      if (answered && !posts.length) {
        announce(0);
      }
    }
  };
  const update = () => {
    change++;
    clearTimeout(timer);
    // Enter now means the new text, not the old choice.
    mark(-1);
    const text = input.value.trim();
    if (text.length >= MIN_LETTERS) {
      timer = window.setTimeout(() => void showPosts(text), TYPING_PAUSE_MS);
    } else if (text) {
      show('posts', []);
    } else {
      show('recent', readSearches().map((search) => ({
        text: search,
        choose: () => {
          input.value = search;
          // requestSubmit is not in Safari 15.
          input.form!.querySelector<HTMLButtonElement>('[type="submit"]')!.click();
        },
      })));
    }
  };

  input.addEventListener('input', update);
  // A click also opens the list again after Escape. Focus alone does it for the keyboard.
  input.addEventListener('focus', update);
  input.addEventListener('click', () => {
    if (panel.hidden) {
      update();
    }
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      // Without this, Escape also empties the field.
      event.preventDefault();
      close();
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !panel.hidden) {
      event.preventDefault();
      // The field itself is one step of the circle, with position -1.
      const steps = choices.length + 1;
      mark((active + 1 + (event.key === 'ArrowDown' ? 1 : steps - 1)) % steps - 1);
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      choices[active].choose();
    }
  });
  // Keeps the focus in the field while the mouse is on the list.
  list.addEventListener('mousedown', (event) => event.preventDefault());
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget as Node | null)) {
      close();
    }
  });
  clear.addEventListener('click', () => {
    saveSearches([]);
    input.focus();
    close();
  });
  input.form!.addEventListener('submit', () => {
    const text = input.value.trim();
    if (text) {
      saveSearches([text, ...readSearches().filter((search) => search !== text)]
        .slice(0, MAX_SEARCHES));
    }
  });
}
