import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Banknote, CreditCard, Landmark, QrCode, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCartStore } from '../store/cartStore';
import { useCheckoutStore } from '../store/checkoutStore';
import { useBusinessSettings, defaultBusinessSettings } from '../hooks/usePublicData';
import { quoteOrder } from '../lib/order';

const methods = [
  ['upi', 'UPI apps', Smartphone], ['qr', 'Scan QR to pay', QrCode], ['card', 'Debit or credit card', CreditCard],
  ['netbanking', 'Net banking', Landmark], ['cod', 'Cash on delivery or pickup', Banknote],
] as const;

export default function Payment() {
  const items = useCartStore((s) => s.items);
  const d = useCheckoutStore();
  const { data: business = defaultBusinessSettings } = useBusinessSettings();
  const [method, setMethod] = useState('');
  const [app, setApp] = useState('');
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof quoteOrder>> | null>(null);
  const ready = d.accepted && d.date && d.name && items.length > 0;

  useEffect(() => {
    if (ready) quoteOrder(d, items, business).then(setQuote).catch((e) => toast.error(e.message));
  }, [business]);

  if (!ready) return <Navigate to="/checkout" replace />;
  const card = 'rounded-2xl border border-cream-300 dark:border-dark-600 bg-white dark:bg-dark-800 p-5';

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 max-w-5xl mx-auto text-dark-900 dark:text-cream-100">
      <div className="flex gap-2 mb-4">{[0, 1, 2, 3, 4].map((n) => <span key={n} className="h-1.5 flex-1 rounded-full bg-gold-500" />)}</div>
      <h1 className="font-playfair text-3xl mb-6">Choose how to pay</h1>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px] items-start">
        <div className="space-y-3">
          {methods.map(([id, label, Icon]) => (
            <div key={id} className={`rounded-2xl border-2 bg-white dark:bg-dark-800 ${method === id ? 'border-gold-500' : 'border-cream-300 dark:border-dark-600'}`}>
              <button aria-expanded={method === id} onClick={() => setMethod(id)} className="w-full flex items-center gap-3 p-4 text-left font-bold">
                <Icon size={22} className="text-gold-500" />{label}
              </button>
              {method === id && (
                <div className="px-4 pb-4 text-sm">
                  {id === 'upi' && <div className="flex flex-wrap gap-2">
                    {['Google Pay', 'PhonePe', 'Paytm', 'BHIM'].map((a) => (
                      <button key={a} aria-pressed={app === a} onClick={() => setApp(a)} className={`rounded-full border border-gold-500 px-4 py-2 ${app === a ? 'bg-gold-500 text-dark-900 font-bold' : ''}`}>{a}</button>
                    ))}
                  </div>}
                  {id === 'qr' && <div className="flex flex-col items-center gap-2 text-center">
                    {/* Deliberately not a scannable code: no money can be collected until ordering is live */}
                    <div className="w-44 h-44 rounded-xl border-2 border-dashed border-gold-500 grid place-items-center"><QrCode size={110} className="opacity-30" /></div>
                    <p>Sample QR for preview only. Please don’t pay yet.</p>
                  </div>}
                  {(id === 'card' || id === 'netbanking') && <p>Coming soon.</p>}
                  {id === 'cod' && <p>Pay when you receive your order.</p>}
                </div>
              )}
            </div>
          ))}
        </div>
        <aside className={`${card} space-y-2 md:sticky md:top-24`}>
          <h2 className="font-playfair text-xl">Order summary</h2>
          {items.map((i) => <p key={i.id} className="flex justify-between gap-3 text-sm"><span>{i.quantity} × {i.product.name} ({i.selectedSize})</span><span>₹{i.price * i.quantity}</span></p>)}
          <p className="text-sm capitalize border-t border-cream-300 dark:border-dark-600 pt-2">{d.type}: {d.date}, {d.slot}</p>
          {quote && <p className="text-sm">Delivery ₹{quote.deliveryFee}, tax ₹{quote.tax}, discount ₹{quote.discount}</p>}
          <p className="flex justify-between font-bold text-lg"><span>{quote?.estimate ? 'Estimated total' : 'Total'}</span><span>{quote ? `₹${quote.total}` : '…'}</span></p>
          <button disabled={!method} onClick={() => toast('Order placement is coming soon. We’re still working on it.', { icon: '🧁' })}
            className="w-full rounded-full bg-gold-500 text-dark-900 font-bold py-3 disabled:opacity-50">Place order</button>
          <Link to="/checkout" className="block text-center underline text-sm">Back to review</Link>
        </aside>
      </div>
    </div>
  );
}
