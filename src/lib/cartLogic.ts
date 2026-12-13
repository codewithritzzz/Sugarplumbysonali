import type { CartItem, Product } from '../types';

// Same line in both carts: keep the larger quantity, so logging in never doubles it
export function mergeItems(saved: CartItem[], local: CartItem[]): CartItem[] {
  const byId = new Map(saved.map((i) => [i.id, i]));
  for (const item of local) {
    const other = byId.get(item.id);
    byId.set(item.id, other ? { ...item, quantity: Math.max(item.quantity, other.quantity) } : item);
  }
  return [...byId.values()];
}

export const isAvailable = (item: CartItem, p?: Product) =>
  !!p && !p.is_sold_out && p.sizes.some((s) => s.label === item.selectedSize) && p.flavors.includes(item.selectedFlavor);

// Refresh each line from the catalog; unavailable lines are kept so the customer can see and remove them
export function revalidate(items: CartItem[], products: Product[]): CartItem[] {
  return items.map((item) => {
    const p = products.find((x) => x.id === item.product.id);
    if (!p) return item;
    const size = p.sizes.find((s) => s.label === item.selectedSize);
    return { ...item, product: p, price: size ? Math.round(p.price * size.multiplier) : item.price };
  });
}
