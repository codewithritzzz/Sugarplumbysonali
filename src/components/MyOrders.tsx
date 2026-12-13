import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export default function MyOrders({ userId }: { userId: string }) {
  const { data: orders, error } = useQuery({
    queryKey: ['my-orders', userId],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      // Filter by email too, so staff see only their own orders here
      const email = auth.user!.email!.replace(/[\\%_]/g, '\\$&');
      const { data, error } = await supabase.from('orders').select('*, order_items(*)')
        .ilike('customer_email', email).order('created_at', { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
  });

  return (
    <section id="orders">
      <h2 className="font-playfair text-2xl mb-2">My orders</h2>
      {error && <p className="text-red-600">Your orders didn’t load. Please refresh.</p>}
      {orders && !orders.length && <p>No orders found for your email yet.</p>}
      {orders?.map((o) => (
        <article key={o.id} className="border-b py-3">
          <p className="font-bold">{o.order_number}: ₹{o.total}</p>
          <p className="capitalize">Status: {o.status.replace(/_/g, ' ')}</p>
          <ul className="text-sm">
            {o.order_items.map((i: { id: string; quantity: number; product_name: string; variant_label: string }) => (
              <li key={i.id}>{i.quantity} × {i.product_name} {i.variant_label}</li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}
