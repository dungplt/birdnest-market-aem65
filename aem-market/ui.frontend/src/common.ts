import { ApiError } from '../../../aem-common/ui.frontend/src/shared/api';

export type State = 'loading' | 'ready' | 'empty' | 'notfound' | 'invalid' | 'error';

export interface Seller {
  id: number;
  name: string;
  province: { name: string };
  commune: { name: string };
}

const ID = /^[0-9]{1,18}$/;

/** The id of the page address, or null when it must not go into a backend path. */
export function pageId(): string | null {
  const id = new URLSearchParams(location.search).get('id');
  return id !== null && ID.test(id) ? id : null;
}

export interface Tag {
  nameVi: string;
  nameEn: string;
  special: boolean;
}

/** Shows the names of the tags in the page language, in the order of the backend. */
export function showTags(holder: HTMLElement, tags: Tag[]): void {
  const vietnamese = document.documentElement.lang.startsWith('vi');
  holder.replaceChildren(...tags.flatMap((tag) => {
    const badge = document.createElement('span');
    badge.className = tag.special ? 'bn-tag bn-tag-special' : 'bn-tag';
    badge.textContent = vietnamese ? tag.nameVi : tag.nameEn;
    // The space keeps the names apart for a screen reader.
    return [badge, ' '];
  }));
  holder.hidden = tags.length === 0;
}

export function place(seller: Seller): string {
  return `${seller.commune.name}, ${seller.province.name}`;
}

/** The element of the root with this data-field. Text of a seller goes in with textContent only. */
export function field(root: ParentNode, name: string): HTMLElement {
  return root.querySelector<HTMLElement>(`[data-field="${name}"]`)!;
}

/** Puts the image into the placeholder. Without an https address, the placeholder stays. */
export function showPhoto(holder: HTMLElement, images: string[], alt = ''): void {
  const url = images[0];
  if (url?.startsWith('https://')) {
    const image = document.createElement('img');
    image.src = url;
    image.alt = alt;
    holder.replaceChildren(image);
  }
}

/** Sets the heading and the browser title to a name from the backend. */
export function setTitle(title: string): void {
  const heading = document.querySelector('main > h1');
  if (heading) {
    heading.textContent = title;
  }
  document.title = title;
}

export function setState(root: HTMLElement, state: State): void {
  root.dataset.state = state;
  root.querySelectorAll<HTMLElement>('[data-bn-message]').forEach((message) => {
    message.hidden = message.dataset.bnMessage !== state;
  });
  root.querySelectorAll<HTMLElement>('[data-bn-view]').forEach((view) => {
    view.hidden = state !== 'ready';
  });
}

/** Runs the request and shows its state. "Try again" runs the same request. */
export function load(root: HTMLElement, request: () => Promise<State>): void {
  const run = async () => {
    setState(root, 'loading');
    try {
      setState(root, await request());
    } catch (error) {
      const status = error instanceof ApiError ? error.status : -1;
      if (status === -1) {
        console.error(error);
      }
      setState(root, status === 404 ? 'notfound' : status === 400 ? 'invalid' : 'error');
    }
  };
  root.querySelector('[data-bn-retry]')?.addEventListener('click', () => {
    // The button goes away, so the focus moves to the message.
    root.querySelector<HTMLElement>('.bn-status')?.focus();
    void run();
  });
  void run();
}
