import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useShopProducts } from '../hooks/useShopProducts';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import type { Product } from '../types';

export function HeartButton({ id }: { id: string }) {
  const { ids, toggle } = useWishlistStore();
  return (
    <button type="button" aria-label="Wishlist" aria-pressed={ids.includes(id)} className="text-gold-500 p-1"
      onClick={(e) => { e.stopPropagation(); toggle(id); }}>
      <Heart size={20} fill={ids.includes(id) ? 'currentColor' : 'none'} />
    </button>
  );
}

function Row({ p }: { p: Product }) {
  const [size, setSize] = useState(p.sizes[0].label);
  const [flavor, setFlavor] = useState(p.flavors[0]);
  const { addItem, openCart } = useCartStore();
  const toggle = useWishlistStore((s) => s.toggle);
  const price = Math.round(p.price * (p.sizes.find((s) => s.label === size)?.multiplier ?? 1));
  const select = 'rounded border p-1 text-gray-900';
  return (
    <div className="flex flex-wrap items-center gap-3 border-b py-3">
      <img src={p.image} alt="" className="w-16 h-16 rounded-lg object-cover" />
      <span className="flex-1">{p.name}, ₹{price}{p.is_sold_out && ' (sold out)'}</span>
      <select aria-label="Size" value={size} onChange={(e) => setSize(e.target.value)} className={select}>{p.sizes.map((s) => <option key={s.label}>{s.label}</option>)}</select>
      <select aria-label="Flavour" value={flavor} onChange={(e) => setFlavor(e.target.value)} className={select}>{p.flavors.map((f) => <option key={f}>{f}</option>)}</select>
      <button disabled={p.is_sold_out} className="rounded-full bg-gold-500 text-dark-900 font-bold px-4 py-1 disabled:opacity-50"
        onClick={() => { addItem(p, { flavor, size, price }); toggle(p.id); openCart(); }}>Move to cart</button>
      <HeartButton id={p.id} />
    </div>
  );
}

export default function Wishlist() {
  const { ids, toggle } = useWishlistStore();
  const { products, isLoading, isError } = useShopProducts();
  if (isLoading) return <p>Loading your wishlist…</p>;
  if (isError) return <p className="text-red-600">Wishlist didn’t load. Please refresh.</p>;
  if (!ids.length) return <p>Your wishlist is empty. <Link to="/products" className="underline">Browse cakes</Link></p>;
  return (
    <>
      {ids.map((id) => {
        const p = products.find((x) => x.id === id);
        return p ? <Row key={id} p={p} /> : (
          <p key={id} className="border-b py-3">This product is no longer available. <button className="underline" onClick={() => { toggle(id).catch(() => toast.error('Try again')); }}>Remove</button></p>
        );
      })}
    </>
  );
}
