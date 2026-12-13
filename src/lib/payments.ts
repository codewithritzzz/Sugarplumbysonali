import type { BusinessSettings } from '../types';

// A future gateway implements this: enable it, and have the backend verify payment before marking anything paid
export interface PaymentProvider {
  id: string;
  label: string;
  isEnabled: (settings: BusinessSettings) => boolean;
}
const soon = (id: string, label: string): PaymentProvider => ({ id, label, isEnabled: () => false });

export const paymentProviders: PaymentProvider[] = [
  { id: 'cod', label: 'Cash on delivery / pickup', isEnabled: (s) => (s as { codEnabled?: boolean }).codEnabled !== false },
  soon('upi', 'UPI'), soon('card', 'Debit or credit card'), soon('netbanking', 'Net banking'),
];
