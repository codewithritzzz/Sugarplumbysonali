import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

// userId is set while signed in; guests keep ids in localStorage only
export const useWishlistStore = create<{ ids: string[]; userId: string | null; toggle: (id: string) => Promise<void> }>()(
  persist(
    (set, get) => ({
      ids: [],
      userId: null,
      toggle: async (id) => {
        const { ids, userId } = get();
        const has = ids.includes(id);
        set({ ids: has ? ids.filter((x) => x !== id) : [...ids, id] });
        if (userId) {
          const table = supabase.from('wishlist');
          const { error } = await (has ? table.delete().eq('product_id', id).eq('user_id', userId) : table.upsert({ user_id: userId, product_id: id }));
          if (error) {
            set({ ids });
            return void toast.error('Wishlist didn’t save. Please try again.');
          }
        }
        toast.success(has ? 'Removed from wishlist' : 'Added to wishlist');
      },
    }),
    { name: 'sugarplum-wishlist' },
  ),
);
