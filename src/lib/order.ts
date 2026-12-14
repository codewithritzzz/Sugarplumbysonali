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
    if (detail?.error) throw new Error(detail.error);
    throw new Unreachable('We could not reach the order service. Please try again.');
  }
  return data as { subtotal: number; discount: number; deliveryFee: number; tax: number; total: number; orderNumber?: string };
}

class Unreachable extends Error {}

// Server totals when available; otherwise an on-screen estimate. No order is ever created from an estimate.
export async function quoteOrder(d: typeof emptyDraft, items: CartItem[], settings: object) {
  try {
    return { ...(await callOrder(d, items, { quote: true })), estimate: false };
  } catch (err) {
    if (!(err instanceof Unreachable)) throw err;
    const s = settings as Record<string, unknown>;
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const freeFrom = Number(s.freeDeliveryThreshold ?? 0);
    const deliveryFee = d.type === 'delivery' && !(freeFrom > 0 && subtotal >= freeFrom) ? Number(s.deliveryFee ?? 0) : 0;
    const tax = Math.round((subtotal * Number(s.taxPercent ?? 0)) / 100);
    return { subtotal, discount: 0, deliveryFee, tax, total: subtotal + deliveryFee + tax, estimate: true };
  }
}
