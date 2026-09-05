import { Order, OrderItem } from '../../shared/models/order.model';

function mapOrderItem(value: unknown): OrderItem | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const id = Number(raw['id']);
  const bookId = Number(raw['bookId']);

  if (!Number.isFinite(id) || !Number.isFinite(bookId)) {
    return null;
  }

  return {
    id,
    bookId,
    title: String(raw['title'] ?? ''),
    unitPrice: Number(raw['unitPrice'] ?? 0) || 0,
    currency: String(raw['currency'] ?? ''),
    quantity: Number(raw['quantity'] ?? 0) || 0,
    lineTotal: Number(raw['lineTotal'] ?? 0) || 0
  };
}

export function mapOrder(value: unknown): Order | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const id = Number(raw['id']);

  if (!Number.isFinite(id)) {
    return null;
  }

  return {
    id,
    orderNumber: String(raw['orderNumber'] ?? ''),
    userId: Number(raw['userId'] ?? 0) || 0,
    status: String(raw['status'] ?? 'new'),
    governorate: String(raw['governorate'] ?? ''),
    address: String(raw['address'] ?? ''),
    contactPhone: String(raw['contactPhone'] ?? ''),
    notes: raw['notes'] === null || raw['notes'] === undefined ? null : String(raw['notes']),
    subtotal: Number(raw['subtotal'] ?? 0) || 0,
    currency: String(raw['currency'] ?? ''),
    items: Array.isArray(raw['items'])
      ? raw['items'].map(mapOrderItem).filter((item): item is OrderItem => Boolean(item))
      : [],
    createdAt: typeof raw['createdAt'] === 'string' ? raw['createdAt'] : null,
    updatedAt: typeof raw['updatedAt'] === 'string' ? raw['updatedAt'] : null
  };
}

export function mapOrders(values: unknown): Order[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return values.map(mapOrder).filter((item): item is Order => Boolean(item));
}
