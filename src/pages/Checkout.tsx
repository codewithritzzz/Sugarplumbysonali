import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useCartStore } from '../store/cartStore';
import { useCheckoutStore } from '../store/checkoutStore';
import { useBusinessSettings, defaultBusinessSettings } from '../hooks/usePublicData';
import { quoteOrder } from '../lib/order';
import Addresses from '../components/Addresses';

const input = 'w-full rounded-xl border border-cream-300 dark:border-dark-600 bg-cream-50 dark:bg-dark-700 p-3 focus:outline-none focus:ring-2 focus:ring-gold-400';
const button = 'rounded-full bg-gold-500 text-dark-900 font-bold px-6 py-2 disabled:opacity-50';
const titles = ['Your details', 'Delivery or pickup', 'Address and schedule', 'Review your order'];

export default function Checkout() {
  const items = useCartStore((s) => s.items);
  const d = useCheckoutStore();
  const [step, setStep] = useState(0);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [code, setCode] = useState(d.coupon);
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof quoteOrder>> | null>(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { data: business = defaultBusinessSettings } = useBusinessSettings();
  const s = business as unknown as Record<string, unknown>;
  const slots = String(s.timeSlots || '10:00-13:00, 13:00-16:00, 16:00-19:00').split(',').map((x) => x.trim()).filter(Boolean);
  // Earliest date in India time, allowing for advance booking
  const minDate = new Date(Date.now() + 5.5 * 3600e3 + Number(s.leadDays ?? 1) * 864e5).toISOString().slice(0, 10);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      setSignedIn(!!user);
      if (!user) return;
      const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
      const now = useCheckoutStore.getState();
      now.set({ name: now.name || p?.full_name || '', email: now.email || user.email || '', phone: now.phone || p?.phone || '' });
    })();
  }, []);

  async function review(coupon: string) {
    setBusy(true);
    try {
      const next = await quoteOrder({ ...useCheckoutStore.getState(), coupon }, items, business);
      if (next.estimate && coupon) toast('Coupons can’t be checked yet, so none has been applied.');
      d.set({ coupon: next.estimate ? '' : coupon });
      setQuote(next);
      setStep(3);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function next(e: FormEvent) {
    e.preventDefault();
    if (step < 2) setStep(step + 1);
    else review(d.coupon);
  }

  const wrap = 'min-h-screen pt-24 pb-16 px-4 max-w-2xl mx-auto space-y-4 dark:text-cream-100';
  if (!items.length) return <div className={wrap}><p>Your cart is empty.</p><Link to="/products" className="underline">Continue shopping</Link></div>;
  if (signedIn === false && s.guestCheckoutEnabled === false) return <div className={wrap}><p>Please sign in to check out.</p><Link to="/login" state={{ from: '/checkout' }} className={button}>Sign in</Link></div>;

  const field = (key: 'name' | 'email' | 'phone' | 'pin', label: string, type = 'text', pattern?: string) => (
    <input className={input} type={type} required pattern={pattern} placeholder={label} aria-label={label} value={d[key]} onChange={(e) => d.set({ [key]: e.target.value })} />
  );

  return (
    <div className={wrap}>
      <div role="progressbar" aria-label="Checkout progress" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={5} className="flex gap-2">
        {[0, 1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? 'bg-gold-500' : 'bg-cream-300 dark:bg-dark-600'}`} />)}
      </div>
      <h1 className="font-playfair text-3xl">{titles[step]}</h1>
      <form onSubmit={next} className={step < 3 ? 'space-y-3 rounded-2xl border border-cream-300 dark:border-dark-600 bg-white dark:bg-dark-800 p-5' : ''}>
        {step === 0 && <>{field('name', 'Full name')}{field('email', 'Email', 'email')}{field('phone', 'Contact number', 'tel', '[0-9+ ]{10,15}')}</>}
        {step === 1 && ['delivery', 'pickup'].filter((t) => s[`${t}Enabled`] !== false).map((t) => (
          <label key={t} className="block capitalize"><input type="radio" name="type" required checked={d.type === t} onChange={() => d.set({ type: t })} /> {t}</label>
        ))}
        {step === 2 && <>
          {d.type === 'delivery' && <>
            <textarea className={input} required placeholder="Delivery address" aria-label="Delivery address" value={d.address} onChange={(e) => d.set({ address: e.target.value })} />
            {field('pin', 'PIN code', 'text', '[0-9]{6}')}
            <Addresses onSelect={(text) => d.set({ address: text.replace(/,?\s*\d{6}$/, ''), pin: text.match(/\d{6}$/)?.[0] ?? '' })} />
            <Link to="/account/addresses" className="underline text-sm block">Edit saved addresses</Link>
          </>}
          <input className={input} type="date" required min={minDate} aria-label="Date" value={d.date} onChange={(e) => d.set({ date: e.target.value })} />
          <select className={input} required aria-label="Time slot" value={d.slot} onChange={(e) => d.set({ slot: e.target.value })}>
            <option value="">Choose a time slot</option>
            {slots.map((x) => <option key={x}>{x}</option>)}
          </select>
          <textarea className={input} placeholder="Special instructions (optional)" aria-label="Special instructions" value={d.instructions} onChange={(e) => d.set({ instructions: e.target.value })} />
        </>}
        {step < 3 && <button className={button} disabled={busy}>{busy ? 'Checking…' : 'Continue'}</button>}
      </form>
      {step === 3 && quote && <>
        {items.map((i) => (
          <div key={i.id} className="flex gap-3 border-b py-2 text-sm">
            <img src={i.product.image} alt="" className="w-16 h-16 rounded-lg object-cover" />
            <p className="flex-1">{i.product.name}<br />{i.selectedSize}, {i.selectedFlavor}{i.message && `, “${i.message}”`}<br />{i.quantity} × ₹{i.price}</p>
          </div>
        ))}
        <div className="rounded-2xl border border-cream-300 dark:border-dark-600 p-4 text-sm space-y-1">
          <p className="font-bold capitalize">{d.type} on {new Date(`${d.date}T00:00`).toLocaleDateString('en-IN', { dateStyle: 'medium' })}, {d.slot}</p>
          <p>{d.name}, {d.phone}</p>
          {d.type === 'delivery' && <p>{d.address}, {d.pin}</p>}
          {d.instructions && <p>Note: {d.instructions}</p>}
          <button className="underline" onClick={() => setStep(2)}>Edit</button>
        </div>
        <div className="flex gap-2">
          <input className={input} placeholder="Coupon code" aria-label="Coupon code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="underline" disabled={busy} onClick={() => review(code.trim())}>Apply</button>
          {d.coupon && <button className="underline" onClick={() => { setCode(''); review(''); }}>Remove</button>}
        </div>
        <p>Subtotal: ₹{quote.subtotal}<br />Discount: −₹{quote.discount}<br />Delivery: ₹{quote.deliveryFee}<br />Tax: ₹{quote.tax}</p>
        <p className="font-bold text-xl">Payable: ₹{quote.total}</p>
        {quote.estimate && <p className="text-sm">This is an estimate. The final amount is confirmed when online ordering opens.</p>}
        <label className="block text-sm"><input type="checkbox" checked={d.accepted} onChange={(e) => d.set({ accepted: e.target.checked })} /> I accept the <a href="/terms" target="_blank" rel="noreferrer" className="underline">Terms &amp; Conditions</a></label>
        <button className={button} disabled={!d.accepted || busy} onClick={() => navigate('/checkout/payment')}>Continue to payment</button>
      </>}
      {step > 0 && <button className="underline block" onClick={() => setStep(step - 1)}>Back</button>}
    </div>
  );
}
