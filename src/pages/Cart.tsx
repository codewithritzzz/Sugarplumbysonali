import { Link } from 'react-router-dom';
import { useCartStore } from '../store/cartStore';
import { useShopProducts } from '../hooks/useShopProducts';
import { useBusinessSettings, defaultBusinessSettings } from '../hooks/usePublicData';
import { isAvailable } from '../lib/cartLogic';

export default function Cart() {
  const { items, updateQuantity, removeItem, clearCart, total } = useCartStore();
  const { products, isLoading } = useShopProducts();
  const { data: business = defaultBusinessSettings } = useBusinessSettings();
  const subtotal = total();
  const freeFrom = Number(business.freeDeliveryThreshold ?? 0);
  const fee = freeFrom > 0 && subtotal >= freeFrom ? 0 : Number(business.deliveryFee ?? 0);
  // Already included in prices; shown so the customer can see it
  const saved = items.reduce((sum, i) => sum + Math.max(0, i.product.base_price - i.product.price) * i.quantity, 0);
  const blocked = !isLoading && items.some((i) => !isAvailable(i, products.find((p) => p.id === i.product.id)));
  const wrap = 'min-h-screen pt-24 pb-16 px-4 max-w-2xl mx-auto space-y-4 dark:text-cream-100';

  if (!items.length) return <div className={wrap}><h1 className="font-playfair text-3xl">Your cart is empty</h1><Link to="/products" className="underline">Continue shopping</Link></div>;
  return (
    <div className={wrap}>
      <h1 className="font-playfair text-3xl">Your cart</h1>
      {items.map((i) => (
        <div key={i.id} className="flex gap-3 border-b py-3">
          <img src={i.product.image} alt="" className="w-20 h-20 rounded-lg object-cover" />
          <div className="flex-1 text-sm">
            <p className="font-bold">{i.product.name}</p>
            <p>{i.selectedSize}, {i.selectedFlavor}{i.message && `, “${i.message}”`}</p>
            <p>₹{i.price} each</p>
            {!isLoading && !isAvailable(i, products.find((p) => p.id === i.product.id)) && <p className="text-red-600">No longer available. Please remove.</p>}
            <button aria-label="Decrease" className="px-3 border rounded" onClick={() => updateQuantity(i.id, i.quantity - 1)}>−</button>
            <span className="px-3">{i.quantity}</span>
            <button aria-label="Increase" className="px-3 border rounded" onClick={() => updateQuantity(i.id, i.quantity + 1)}>+</button>
            <button className="ml-4 underline" onClick={() => removeItem(i.id)}>Remove</button>
          </div>
          <p>₹{i.price * i.quantity}</p>
        </div>
      ))}
      <button className="underline text-sm" onClick={() => window.confirm('Clear your cart?') && clearCart()}>Clear cart</button>
      <div className="space-y-1">
        <p>Subtotal: ₹{subtotal}</p>
        {saved > 0 && <p>You save ₹{saved} (already included)</p>}
        <p>Estimated delivery: {fee ? `₹${fee}` : 'Free'} (pickup is free)</p>
        <p className="font-bold text-lg">Total with delivery: ₹{subtotal + fee}</p>
      </div>
      <Link to="/products" className="underline mr-4">Continue shopping</Link>
      {blocked ? <span className="text-red-600">Remove unavailable items to check out.</span> : <Link to="/checkout" className="inline-block rounded-full bg-gold-500 text-dark-900 font-bold px-5 py-2">Proceed to checkout</Link>}
    </div>
  );
}
