import { CheckoutAddress } from './checkout-address.model';
import { OrderStatus } from './order-status.type';

export interface Order {
  id: string;
  userId: string;
  bookIds: string[];
  amount: Record<string, number>;
  status: OrderStatus;
  address: CheckoutAddress;
  createdAt: Date | null;
}
