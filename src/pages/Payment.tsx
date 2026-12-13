import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useCartStore } from '../store/cartStore';
import { emptyDraft, useCheckoutStore } from '../store/checkoutStore';
import { useBusinessSettings, defaultBusinessSettings } from '../hooks/usePublicData';
import { paymentProviders } from '../lib/payments';
import { callOrder } from '../lib/order';

const button = 'inline-block rounded-full bg-gold-500 text-dark-900 font-bold px-6 py-2 disabled:opacity-50';

export default function Payment() {
  const { items, clearCart } = useCartStore();
  const d = useCheckoutStore();
  const { data: business = defaultBusinessSettings } = useBusinessSettings();
  const [method, setMethod] = useState('');
  const [busy, setBusy] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [done, setDone] = useState<{ number: string; total: number; lines: string[]; when: string } | null>(null);
  const ready = d.accepted && d.date && d.name && items.length > 0;

  useEffect(() => {
    if (ready) callOrder(d, items, { quote: true }).then((q) => setTotal(q.total)).catch((e) => toast.error(e.message));
  }, []);

  const wrap = 'min-h-screen pt-24 pb-16 px-4 max-w-xl mx-auto space-y-4 dark:text-cream-100';
  if (done) return (
    <div className={wrap}>
      <h1 className="font-playfair text-3xl">Order placed</h1>
      <p className="text-xl font-bold">{done.number}</p>
      {done.lines.map((l) => <p key={l}>{l}</p>)}
      <p>Total ₹{done.total}, to be paid on {done.when.startsWith('pickup') ? 'pickup' : 'delivery'}.</p>
      <p>Scheduled {done.when}</p>
      <Link to="/account/orders" className={button}>Track order</Link>
      <Link to="/products" className="underline block">Continue shopping</Link>
      <a className="underline block" target="_blank" rel="noreferrer" href={`https://wa.me/${business.whatsappNumber}?text=${encodeURIComponent(`Hi, about my order ${done.number}`)}`}>Contact us on WhatsApp</a>
    </div>
  );
  if (!ready) return <Navigate to="/checkout" replace />;

  async function place() {
    setBusy(true);
    // Same id on every retry, so a double click or lost reply cannot create two orders
    const requestId = d.requestId || crypto.randomUUID();
    d.set({ requestId });
    try {
      const result = await callOrder(d, items, { paymentMethod: method, requestId, expectedTotal: total });
      setDone({ number: result.orderNumber!, total: result.total, when: `${d.type} on ${d.date}, ${d.slot}`, lines: items.map((i) => `${i.quantity} × ${i.product.name} (${i.selectedSize})`) });
      clearCart();
      d.set({ ...emptyDraft, name: d.name, email: d.email, phone: d.phone });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={wrap}>
      <p className="text-sm">Step 5 of 5</p>
      <h1 className="font-playfair text-3xl">Payment</h1>
      {paymentProviders.map((p) => (
        <label key={p.id} className={`block rounded-xl border border-gold-500 p-3 ${p.isEnabled(business) ? '' : 'opacity-50'}`}>
          <input type="radio" name="pay" disabled={!p.isEnabled(business)} checked={method === p.id} onChange={() => setMethod(p.id)} /> {p.label}
          {!p.isEnabled(business) && <span className="float-right text-sm">{p.id === 'cod' ? 'Unavailable' : 'Coming Soon'}</span>}
        </label>
      ))}
      <button className={button} disabled={!method || total === null || busy} onClick={place}>{busy ? 'Placing order…' : total === null ? 'Checking total…' : `Place order, ₹${total}`}</button>
      <Link to="/checkout" className="underline block">Back</Link>
    </div>
  );
}
