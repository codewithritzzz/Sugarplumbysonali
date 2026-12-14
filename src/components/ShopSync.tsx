import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { emptyDraft, useCheckoutStore } from '../store/checkoutStore';
import { useQueryClient } from '@tanstack/react-query';
import { useShopProducts } from '../hooks/useShopProducts';
import { mergeItems, revalidate } from '../lib/cartLogic';

export default function ShopSync() {
  const [userId, setUserId] = useState<string | null>(null);
  const [readyFor, setReadyFor] = useState<string | null>(null);
  const client = useQueryClient();
  const items = useCartStore((s) => s.items);
  const { products, isSuccess } = useShopProducts();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user.id ?? null;
      // If the account that used this browser signs out or changes, remove everything of theirs.
      // A guest signing in has no owner yet, so their cart is kept and merged.
      const owner = localStorage.getItem('sp-owner');
      if (owner && owner !== next) {
        useCartStore.setState({ items: [], orders: [] });
        useWishlistStore.setState({ ids: [], userId: null });
        useCheckoutStore.setState(emptyDraft);
        for (const key of ['addresses', 'my-orders', 'wishlist']) client.removeQueries({ queryKey: [key] });
      }
      if (next) localStorage.setItem('sp-owner', next);
      else localStorage.removeItem('sp-owner');
      setUserId(next);
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    setReadyFor(null);
    if (!userId) return;
    let current = true;
    (async () => {
      const [cart, wish] = await Promise.all([
        supabase.from('carts').select('items').eq('user_id', userId).maybeSingle(),
        supabase.from('wishlist').select('product_id').eq('user_id', userId),
      ]);
      if (!current) return;
      if (cart.error || wish.error) return void toast.error('Your saved cart didn’t load.');
      const state = useWishlistStore.getState();
      const firstMerge = state.userId !== userId;
      const remote = wish.data.map((r) => r.product_id as string);
      // Merge guest data once per sign-in; after that the saved copy wins, so removals on other devices stick
      useCartStore.setState((s) => ({ items: firstMerge ? mergeItems(cart.data?.items ?? [], s.items) : cart.data?.items ?? s.items }));
      const guest = firstMerge ? state.ids.filter((id) => !remote.includes(id)) : [];
      if (guest.length) await supabase.from('wishlist').upsert(guest.map((product_id) => ({ user_id: userId, product_id })));
      useWishlistStore.setState({ ids: [...remote, ...guest], userId });
      setReadyFor(userId);
    })();
    return () => { current = false; };
  }, [userId]);

  useEffect(() => {
    if (!userId || readyFor !== userId) return;
    const timer = setTimeout(async () => {
      const { error } = await supabase.from('carts').upsert({ user_id: userId, items, updated_at: new Date().toISOString() });
      if (error) toast.error('Your cart didn’t save.');
    }, 500);
    return () => clearTimeout(timer);
  }, [items, readyFor, userId]);

  useEffect(() => {
    if (!isSuccess) return;
    const next = revalidate(items, products);
    if (JSON.stringify(next) !== JSON.stringify(items)) useCartStore.setState({ items: next });
  }, [items, products, isSuccess]);

  return null;
}
