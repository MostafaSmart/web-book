import { CheckoutAddress } from './checkout-address.model';

export type CheckoutFormValue = CheckoutAddress & {
  notes?: string;
};
