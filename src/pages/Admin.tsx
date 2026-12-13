import ContentEditor from '../components/ContentEditor';
import { useEffect, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useCategories, useGallery, useGalleryCategories, useProducts, useBusinessSettings } from '../hooks/usePublicData';
import type { Product } from '../types';

const input = 'w-full rounded-lg border border-gray-300 bg-white text-gray-900 p-2';
const button = 'rounded-lg bg-gold-500 text-dark-900 font-bold px-4 py-2 disabled:opacity-50';
const list = (v: FormDataEntryValue | null) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

export default function Admin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingUp, setSigningUp] = useState(false);

  async function check() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setIsAdmin(false);
    const { data: row } = await supabase.from('admin_users').select('id').eq('id', data.user.id).maybeSingle();
    setIsAdmin(!!row);
    if (!row) toast('Your account is waiting for the owner to approve admin access.');
  }
  useEffect(() => { check(); }, []);

  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const credentials = { email: String(f.get('email')), password: String(f.get('password')) };
    if (signingUp) {
      const { data, error } = await supabase.auth.signUp({
        ...credentials,
        options: { emailRedirectTo: `${window.location.origin}/admin` },
      });
      if (error) return toast.error(error.message);
      await supabase.auth.signOut();
      setSigningUp(false);
      toast.success(data.session ? 'Account created. Sign in once it is approved.' : 'Check your email to confirm your account, then sign in.');
      return;
    }
    const { error } = await supabase.auth.signInWithPassword(credentials);
    if (error) toast.error(error.message);
    else check();
  }

  return (
    <div className="pt-24 pb-16 px-4 max-w-2xl mx-auto min-h-screen dark:text-cream-200">
      <h1 className="font-playfair text-3xl mb-6">Manage products</h1>
      {isAdmin ? (
        <>
          <Manager onSignOut={async () => { await supabase.auth.signOut(); setIsAdmin(false); }} />
          <Orders />
          <GalleryManager />
          <Settings />
          <ContentEditor />
        </>
      ) : (
        <form onSubmit={signIn} className="space-y-3">
          <input name="email" type="email" required placeholder="Email" aria-label="Email" className={input} />
          <input name="password" type="password" required minLength={signingUp ? 8 : undefined} placeholder="Password" aria-label="Password" className={input} />
          <button className={button}>{signingUp ? 'Create account' : 'Sign in'}</button>
          <button type="button" className="block underline" onClick={() => setSigningUp(!signingUp)}>
            {signingUp ? 'I already have an account' : 'Create an account'}
          </button>
        </form>
      )}
    </div>
  );
}

function Manager({ onSignOut }: { onSignOut: () => void }) {
  const { data: products = [] } = useProducts();
  const { data: categories = [] } = useCategories();
  const client = useQueryClient();
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [busy, setBusy] = useState(false);
  const p = editing === 'new' ? null : editing;
  const refresh = () => client.invalidateQueries({ queryKey: ['products'] });

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const name = String(f.get('name')).trim();
      const row = {
        name,
        category_id: String(f.get('category')),
        base_price: Number(f.get('price')),
        discounted_price: null,
        description: String(f.get('description')),
        flavors: list(f.get('flavors')),
        allergens: list(f.get('allergens')),
        badge: String(f.get('badge')).trim() || null,
        is_featured: f.has('featured'),
        is_active: f.has('active'),
        is_sold_out: f.has('soldout'),
      };
      const query = p
        ? supabase.from('products').update(row).eq('id', p.id)
        : supabase.from('products').insert({ ...row, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}` });
      const { data, error } = await query.select('id').single();
      if (error) throw error;
      // Keep editing this row if the photo upload fails, so a retry doesn't duplicate it
      if (!p) setEditing({ ...(row as unknown as Product), id: data.id });

      const file = f.get('photo') as File;
      if (file.size) {
        const path = `${data.id}/${Date.now()}.${file.name.split('.').pop()}`;
        const upload = await supabase.storage.from('product-images').upload(path, file);
        if (upload.error) throw upload.error;
        const url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
        const old = await supabase.from('product_images').update({ is_main: false }).eq('product_id', data.id);
        if (old.error) throw old.error;
        const added = await supabase.from('product_images').insert({ product_id: data.id, url, alt_text: name, is_main: true });
        if (added.error) throw added.error;
      }
      toast.success('Saved');
      setEditing(null);
    } catch (err) {
      toast.error((err as { message: string }).message);
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function remove(product: Product) {
    if (!window.confirm(`Remove ${product.name} from the shop?`)) return;
    const { error } = await supabase.from('products').update({ is_archived: true }).eq('id', product.id);
    if (error) toast.error(error.message);
    else toast.success('Removed');
    refresh();
  }

  if (editing) {
    const field = (label: string, name: string, value: string | number = '', type = 'text') => (
      <label className="block">{label}
        <input name={name} type={type} min={0} defaultValue={value} required={name === 'name' || name === 'price'} className={input} />
      </label>
    );
    return (
      <form key={p?.id ?? 'new'} onSubmit={save} className="space-y-3">
        {field('Name', 'name', p?.name)}
        <label className="block">Category
          <select name="category" required defaultValue={p?.category_id ?? ''} className={input}>
            <option value="">Choose one</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {field('Price (₹)', 'price', p ? p.discounted_price ?? p.base_price : '', 'number')}
        <label className="block">Description
          <textarea name="description" defaultValue={p?.description} className={input} />
        </label>
        {field('Flavours (comma separated)', 'flavors', p?.flavors.join(', '))}
        {field('Allergens (comma separated)', 'allergens', p?.allergens.join(', '))}
        {field('Badge (optional)', 'badge', p?.badge ?? '')}
        <label className="block">Photo
          <input name="photo" type="file" accept="image/*" className="block" />
        </label>
        <label className="block"><input name="featured" type="checkbox" defaultChecked={p?.is_featured} /> Show on home page</label>
        <label className="block"><input name="active" type="checkbox" defaultChecked={p?.is_active ?? true} /> Visible in shop</label>
        <label className="block"><input name="soldout" type="checkbox" defaultChecked={p?.is_sold_out} /> Sold out</label>
        <button className={button} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="ml-4 underline" onClick={() => setEditing(null)}>Cancel</button>
      </form>
    );
  }

  return (
    <div>
      <button className={button} onClick={() => setEditing('new')}>Add product</button>
      <button className="ml-4 underline" onClick={onSignOut}>Sign out</button>
      <ul className="mt-6 divide-y">
        {products.filter((x) => !x.is_archived).map((x) => (
          <li key={x.id} className="py-3 flex gap-4">
            <span className="flex-1">{x.name}{!x.is_active && ' (hidden)'}</span>
            <button className="underline" onClick={() => setEditing(x)}>Edit</button>
            <button className="underline text-red-600" onClick={() => remove(x)}>Remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const statuses = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled'];

function Orders() {
  const { data: orders = [], error, refetch } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data, error } = await supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
    refetchInterval: 60000,
  });

  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', id);
    if (error) toast.error(error.message);
    refetch();
  }

  return (
    <section className="mt-10">
      <h2 className="font-playfair text-2xl mb-3">Latest orders</h2>
      {error && <p className="text-red-600">Orders didn’t load: {error.message}</p>}
      {!error && !orders.length && <p>No orders yet.</p>}
      {orders.map((o) => (
        <article key={o.id} className="border-b py-3 space-y-1">
          <p className="font-bold">{o.order_number}: {o.customer_name}, ₹{o.total}</p>
          <p>{o.customer_phone}, {o.delivery_type} {o.scheduled_date} {o.scheduled_time}</p>
          <p>{o.delivery_address}</p>
          <ul>
            {o.order_items.map((i: { id: string; quantity: number; product_name: string; variant_label: string }) => (
              <li key={i.id}>{i.quantity} × {i.product_name} {i.variant_label}</li>
            ))}
          </ul>
          {o.customization?.items?.map((c: { name: string; flavor: string; message?: string }, n: number) => (
            <p key={n} className="text-sm">{c.name}: {c.flavor}{c.message && `, message “${c.message}”`}</p>
          ))}
          <select aria-label="Order status" value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} className={input}>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </article>
      ))}
    </section>
  );
}

function GalleryManager() {
  const { data: images = [], refetch } = useGallery();
  const { data: cats = [], refetch: refetchCats } = useGalleryCategories();

  async function addCategory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get('name')).trim();
    const { error } = await supabase.from('gallery_categories').insert({ name, slug: name.toLowerCase().replace(/\s+/g, '-') });
    if (error) return toast.error(error.message);
    form.reset();
    refetchCats();
  }

  async function removeCategory(id: string) {
    if (!window.confirm('Remove this category? Its photos stay under All.')) return;
    const { error } = await supabase.from('gallery_categories').delete().eq('id', id);
    if (error) toast.error(error.message);
    refetchCats();
  }
  const [busy, setBusy] = useState(false);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const file = f.get('photo') as File;
    setBusy(true);
    const path = `${Date.now()}.${file.name.split('.').pop()}`;
    let error: { message: string } | null = (await supabase.storage.from('gallery').upload(path, file)).error;
    if (!error) {
      const src = supabase.storage.from('gallery').getPublicUrl(path).data.publicUrl;
      ({ error } = await supabase.from('gallery').insert({ src, alt_text: String(f.get('alt')), category_slug: String(f.get('category')) }));
    }
    setBusy(false);
    if (error) return toast.error(error.message);
    form.reset();
    toast.success('Photo added');
    refetch();
  }

  async function remove(id: string) {
    if (!window.confirm('Remove this photo?')) return;
    const { error } = await supabase.from('gallery').delete().eq('id', id);
    if (error) toast.error(error.message);
    refetch();
  }

  return (
    <section className="mt-10 space-y-3">
      <h2 className="font-playfair text-2xl">Gallery photos</h2>
      <form onSubmit={add} className="space-y-3">
        <input name="photo" type="file" accept="image/*" required aria-label="Photo" />
        <input name="alt" required placeholder="Describe the photo" aria-label="Description" className={input} />
        <select name="category" aria-label="Category" className={input}>
          {cats.filter((c) => c.slug !== 'all').map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <button className={button} disabled={busy}>{busy ? 'Uploading…' : 'Add photo'}</button>
      </form>
      <form onSubmit={addCategory} className="flex gap-2">
        <input name="name" required placeholder="New category" aria-label="New category" className={input} />
        <button className={button}>Add</button>
      </form>
      <p>{cats.filter((c) => c.slug !== 'all').map((c) => <button key={c.id} className="mr-3 underline" onClick={() => removeCategory(c.id)}>Remove {c.name}</button>)}</p>
      <div className="grid grid-cols-3 gap-3">
        {images.map((i) => (
          <figure key={i.id}>
            <img src={i.src} alt={i.alt} className="aspect-square object-cover rounded-lg" />
            <button className="underline text-red-600" onClick={() => remove(i.id)}>Remove</button>
          </figure>
        ))}
      </div>
    </section>
  );
}

function Settings() {
  // isPlaceholderData: don't show (or save) defaults before the saved values arrive
  const { data, isPlaceholderData, isError, refetch } = useBusinessSettings();

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const value = {
      ...data,
      whatsappNumber: String(f.get('whatsappNumber')).replace(/\D/g, ''),
      deliveryFee: Number(f.get('deliveryFee')),
      minOrderValue: Number(f.get('minOrderValue')),
      deliveryEnabled: f.has('deliveryEnabled'),
      pickupEnabled: f.has('pickupEnabled'),
    };
    const { error } = await supabase.from('site_settings').upsert({ key: 'business', value }, { onConflict: 'key' });
    if (error) return toast.error(error.message);
    toast.success('Settings saved');
    refetch();
  }

  if (isError) return <p className="mt-10 text-red-600">Settings didn’t load. Please refresh.</p>;
  if (!data || isPlaceholderData) return null;
  return (
    <form onSubmit={save} className="mt-10 space-y-3">
      <h2 className="font-playfair text-2xl">Shop settings</h2>
      <label className="block">WhatsApp number (with country code)
        <input name="whatsappNumber" required defaultValue={data.whatsappNumber} className={input} />
      </label>
      <label className="block">Delivery fee (₹)
        <input name="deliveryFee" type="number" min={0} defaultValue={data.deliveryFee} className={input} />
      </label>
      <label className="block">Minimum order (₹)
        <input name="minOrderValue" type="number" min={0} defaultValue={data.minOrderValue} className={input} />
      </label>
      <label className="block"><input name="deliveryEnabled" type="checkbox" defaultChecked={data.deliveryEnabled} /> Offer delivery</label>
      <label className="block"><input name="pickupEnabled" type="checkbox" defaultChecked={data.pickupEnabled} /> Offer pickup</label>
      <button className={button}>Save settings</button>
    </form>
  );
}
