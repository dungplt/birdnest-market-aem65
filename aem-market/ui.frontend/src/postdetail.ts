import { getJson } from '../../../aem-common/ui.frontend/src/shared/api';
import { formatPrice } from '../../../aem-common/ui.frontend/src/shared/format';
import {
  field, load, pageId, place, Seller, setState, setTitle, showPhoto, showTags, Tag,
} from './common';

interface Post {
  title: string;
  description: string;
  /** False when the seller switched the post off. It then holds no stock. */
  active: boolean;
  lines: {
    productCode: 'RAW_NEST' | 'CLEANED_NEST';
    pricePer100g: number;
    quantity: { text: string };
    outOfStock: boolean;
  }[];
  images: string[];
  seller: Seller;
  tags: Tag[];
}

export function initPostDetail(root: HTMLElement, api: string): void {
  const id = pageId();
  if (id === null) {
    setState(root, 'notfound');
    return;
  }
  load(root, async () => {
    const post = await getJson<Post>(`${api}/api/listings/${id}`);
    const line = post.lines[0];
    setTitle(post.title);
    showPhoto(field(root, 'photo'), post.images, post.title);
    showTags(field(root, 'tags'), post.tags);
    field(root, 'off').hidden = post.active;
    field(root, 'out').hidden = !post.active || !line.outOfStock;
    field(root, 'stock').hidden = !post.active;
    field(root, 'price').textContent = formatPrice(line.pricePer100g);
    const type = field(root, 'type');
    type.textContent = (line.productCode === 'RAW_NEST'
      ? type.dataset.rawNest : type.dataset.cleanedNest)!;
    field(root, 'quantity').textContent = line.quantity.text;
    field(root, 'seller').textContent = post.seller.name;
    field(root, 'place').textContent = place(post.seller);
    const store = field(root, 'store') as HTMLAnchorElement;
    store.href = `${root.dataset.storeUrl}?id=${post.seller.id}`;
    field(root, 'description').textContent = post.description;
    field(root, 'about').hidden = !post.description;
    return 'ready';
  });
}
