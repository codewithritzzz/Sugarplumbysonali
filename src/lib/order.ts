import { supabase } from './supabase';
import type { CartItem } from '../types';
import type { emptyDraft } from '../store/checkoutStore';

export async function callOrder(d: typeof emptyDraft, items: CartItem[], extra: object) {
  const { data, error } = await supabase.functions.invoke('checkout-order', {
    body: {
      customerName: d.name, customerEmail: d.email, customerPhone: d.phone,
      deliveryType: d.type, deliveryAddress: d.type === 'delivery' ? `${d.address}, ${d.pin}` : null, pin: d.pin,
      scheduledDate: d.date, scheduledTime: d.slot, instructions: d.instructions, couponCode: d.coupon || undefined,
      items: items.map((i) => ({ productId: i.product.id, variantLabel: i.selectedSize, quantity: i.quantity })),
      customization: { items: items.map((i) => ({ name: i.product.name, flavor: i.selectedFlavor, message: i.message })) },
      ...extra,
    },
  });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error ?? 'We could not reach the order service. Please try again.');
  }
  return data as { subtotal: number; discount: number; deliveryFee: number; tax: number; total: number; orderNumber?: string };
}
