import toast from 'react-hot-toast';
import { useShopProducts } from '../hooks/useShopProducts';
import { useCartStore } from '../store/cartStore';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export default function MyOrders({ userId }: { userId: string }) {
  const { products } = useShopProducts();
  const { addItem, openCart } = useCartStore();

  function reorder(order: { order_items: { product_id: string; product_name: string; variant_label: string; quantity: number }[]; customization?: { items?: { name: string; flavor: string }[] } }) {
    let added = 0;
    for (const item of order.order_items) {
      const product = products.find((p) => p.id === item.product_id);
      if (!product || product.is_sold_out) continue;
      const size = product.sizes.find((s) => s.label === item.variant_label) ?? product.sizes[0];
      const flavor = order.customization?.items?.find((c) => c.name === item.product_name)?.flavor ?? product.flavors[0];
      for (let n = 0; n < item.quantity; n++) {
        addItem(product, { flavor, size: size.label, message: '', price: Math.round(product.price * size.multiplier) });
      }
      added++;
    }
    if (added < order.order_items.length) toast('Some items are no longer available.');
    if (added) openCart();
  }

  async function cancel(id: string) {
    if (!window.confirm('Cancel this order?')) return;
    const { data, error } = await supabase.rpc('cancel_my_order', { order_id: id });
    if (error || !data) toast.error('This order can no longer be cancelled here. Please contact us.');
    else toast.success('Order cancelled');
    refetch();
  }

  function printSummary(o: { order_number: string; created_at: string; total: number; status: string; order_items: { quantity: number; product_name: string; variant_label: string }[] }) {
    const win = window.open('', '_blank');
    if (!win) return toast.error('Allow pop-ups to print the summary.');
    const pre = win.document.createElement('pre');
    pre.textContent = [`Sugar Plum by Sonali`, `Order ${o.order_number}`, new Date(o.created_at).toLocaleDateString('en-IN'), '',
      ...o.order_items.map((i) => `${i.quantity} x ${i.product_name} ${i.variant_label}`), '', `Total: Rs ${o.total}`, `Status: ${o.status}`].join('\n');
    win.document.body.append(pre);
    win.print();
  }

  const { data: orders, error, refetch } = useQuery({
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
          <p className="text-sm">{new Date(o.created_at).toLocaleDateString('en-IN')}, payment: {o.payment_status ?? 'pending'} ({o.payment_method})</p>
          <p className="capitalize">Status: {o.status.replace(/_/g, ' ')}</p>
          <ul className="text-sm">
            {o.order_items.map((i: { id: string; quantity: number; product_name: string; variant_label: string }) => (
              <li key={i.id} className="flex items-center gap-2"><img src={products.find((p) => p.id === (i as { product_id?: string }).product_id)?.image ?? '/sugarplumlogo.jpeg'} alt="" className="w-10 h-10 rounded object-cover" />{i.quantity} × {i.product_name} {i.variant_label}</li>
            ))}
          </ul>
          <button className="underline mr-4" onClick={() => reorder(o)}>Order again</button>
          <button className="underline mr-4" onClick={() => printSummary(o)}>Print or save summary</button>
          {['pending', 'confirmed'].includes(o.status) && (
            <button className="underline text-red-600" onClick={() => cancel(o.id)}>Cancel order</button>
          )}
        </article>
      ))}
    </section>
  );
}
