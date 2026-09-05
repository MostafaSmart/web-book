import { Cart, CartItem } from '../../shared/models/cart.model';

function mapCartItem(value: unknown): CartItem | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const bookId = Number(raw['bookId']);

  if (!Number.isFinite(bookId)) {
    return null;
  }

  return {
    bookId,
    title: String(raw['title'] ?? ''),
    unitPrice: Number(raw['unitPrice'] ?? 0) || 0,
    currency: String(raw['currency'] ?? ''),
    quantity: Number(raw['quantity'] ?? 0) || 0,
    lineTotal: Number(raw['lineTotal'] ?? 0) || 0,
    coverImage: typeof raw['coverImage'] === 'string' ? raw['coverImage'] : undefined,
    authorName: typeof raw['authorName'] === 'string' ? raw['authorName'] : undefined,
    availableQuantity:
      raw['availableQuantity'] === undefined || raw['availableQuantity'] === null
        ? undefined
        : Number(raw['availableQuantity']) || 0
  };
}

export function mapCart(value: unknown): Cart {
  if (!value || typeof value !== 'object') {
    return {
      items: [],
      itemsCount: 0,
      totalQuantity: 0,
      subtotal: 0,
      currency: ''
    };
  }

  const raw = value as Record<string, unknown>;
  const items = Array.isArray(raw['items'])
    ? raw['items'].map(mapCartItem).filter((item): item is CartItem => Boolean(item))
    : [];

  return {
    items,
    itemsCount: Number(raw['itemsCount'] ?? items.length) || items.length,
    totalQuantity:
      Number(raw['totalQuantity'] ?? items.reduce((sum, item) => sum + item.quantity, 0)) || 0,
    subtotal: Number(raw['subtotal'] ?? 0) || 0,
    currency: String(raw['currency'] ?? '')
  };
}
