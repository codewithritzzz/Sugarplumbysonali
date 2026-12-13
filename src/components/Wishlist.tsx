import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useShopProducts } from '../hooks/useShopProducts';

function useWishlist() {
  const client = useQueryClient();
  const { data: ids = [] } = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => ((await supabase.from('wishlist').select('product_id')).data ?? []).map((r) => r.product_id as string),
  });
  async function toggle(id: string) {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return toast('Sign in to save favourites.');
    const table = supabase.from('wishlist');
    const { error } = await (ids.includes(id) ? table.delete().eq('product_id', id) : table.insert({ product_id: id }));
    if (error) toast.error(error.message);
    client.invalidateQueries({ queryKey: ['wishlist'] });
  }
  return { ids, toggle };
}

export function HeartButton({ id }: { id: string }) {
  const { ids, toggle } = useWishlist();
  return (
    <button type="button" aria-label="Wishlist" aria-pressed={ids.includes(id)} className="text-gold-500 p-1"
      onClick={(e) => { e.stopPropagation(); toggle(id); }}>
      <Heart size={20} fill={ids.includes(id) ? 'currentColor' : 'none'} />
    </button>
  );
}

export default function Wishlist() {
  const { ids } = useWishlist();
  const { products } = useShopProducts();
  const saved = products.filter((p) => ids.includes(p.id));
  if (!saved.length) return <p>No favourites yet. <Link to="/products" className="underline">Browse cakes</Link></p>;
  return (
    <>
      {saved.map((p) => (
        <div key={p.id} className="flex items-center gap-3 border-b py-2">
          <img src={p.image} alt="" className="w-16 h-16 rounded-lg object-cover" />
          <Link to="/products" className="flex-1">{p.name}, ₹{p.price}</Link>
          <HeartButton id={p.id} />
        </div>
      ))}
    </>
  );
}
