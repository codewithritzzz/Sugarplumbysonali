import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { useCategories, useProducts } from '../hooks/usePublicData';
import type { Product } from '../types';

const input = 'w-full rounded-lg border border-gray-300 bg-white text-gray-900 p-2';
const button = 'rounded-lg bg-gold-500 text-dark-900 font-bold px-4 py-2 disabled:opacity-50';
const list = (v: FormDataEntryValue | null) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

export default function Admin() {
  const [isAdmin, setIsAdmin] = useState(false);

  async function check() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setIsAdmin(false);
    const { data: row } = await supabase.from('admin_users').select('id').eq('id', data.user.id).maybeSingle();
    setIsAdmin(!!row);
    if (!row) toast.error('This account does not have admin access.');
  }
  useEffect(() => { check(); }, []);

  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get('email')),
      password: String(f.get('password')),
    });
    if (error) toast.error(error.message);
    else check();
  }

  return (
    <div className="pt-24 pb-16 px-4 max-w-2xl mx-auto min-h-screen dark:text-cream-200">
      <h1 className="font-playfair text-3xl mb-6">Manage products</h1>
      {isAdmin ? (
        <Manager onSignOut={async () => { await supabase.auth.signOut(); setIsAdmin(false); }} />
      ) : (
        <form onSubmit={signIn} className="space-y-3">
          <input name="email" type="email" required placeholder="Email" aria-label="Email" className={input} />
          <input name="password" type="password" required placeholder="Password" aria-label="Password" className={input} />
          <button className={button}>Sign in</button>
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
