import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

type Address = Record<'id' | 'label' | 'recipient' | 'phone' | 'house' | 'building' | 'street' | 'landmark' | 'city' | 'state' | 'pin', string> & { is_default: boolean };
const fields = [['recipient', 'Recipient name'], ['phone', 'Contact number'], ['house', 'Flat or house number'], ['building', 'Building'], ['street', 'Street'], ['landmark', 'Landmark'], ['city', 'City'], ['state', 'State'], ['pin', 'PIN code']] as const;
const oneLine = (a: Address) => [a.recipient, a.phone, a.house, a.building, a.street, a.landmark, a.city, a.state, a.pin].filter(Boolean).join(', ');
const input = 'w-full rounded-lg border border-gray-300 bg-white text-gray-900 p-2';

// onSelect switches on the checkout picker
export default function Addresses({ onSelect }: { onSelect?: (text: string) => void }) {
  const [editing, setEditing] = useState<Partial<Address> | null>(null);
  const { data, error, refetch } = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      if (!auth.session) return null;
      const { data, error } = await supabase.from('addresses').select('*').eq('user_id', auth.session.user.id).order('is_default', { ascending: false });
      if (error) throw error;
      return data as Address[];
    },
    gcTime: 0,
  });
  const list = data ?? [];

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();
    const f = new FormData(e.currentTarget);
    const row = { ...Object.fromEntries(f), is_default: false } as unknown as Address;
    const query = editing!.id
      ? supabase.from('addresses').update({ ...row, is_default: editing!.is_default }).eq('id', editing!.id)
      : supabase.from('addresses').insert(row);
    const { error } = await query;
    if (error) return toast.error(error.message);
    onSelect?.(oneLine(row));
    setEditing(null);
    refetch();
  }

  async function change(id: string, remove: boolean) {
    if (remove && !window.confirm('Delete this address?')) return;
    if (!remove) await supabase.from('addresses').update({ is_default: false }).eq('is_default', true);
    const table = supabase.from('addresses');
    const { error } = await (remove ? table.delete() : table.update({ is_default: true })).eq('id', id);
    if (error) toast.error(error.message);
    refetch();
  }

  if (onSelect && !data) return null; // guests type the address

  return (
    <div className="space-y-3">
      {error && <p className="text-red-600">Addresses didn’t load. Please refresh.</p>}
      {list.map((a) => (
        <div key={a.id} className="rounded-xl border border-gold-500 p-3 text-sm">
          <p><b>{a.label}</b>{a.is_default && ' (default)'}</p>
          <p>{oneLine(a)}</p>
          {onSelect ? (
            <button type="button" className="underline" onClick={() => onSelect(oneLine(a))}>Deliver here</button>
          ) : (
            <div className="flex gap-4 underline">
              <button onClick={() => setEditing(a)}>Edit</button>
              {!a.is_default && <button onClick={() => change(a.id, false)}>Set default</button>}
              <button onClick={() => change(a.id, true)}>Delete</button>
            </div>
          )}
        </div>
      ))}
      {editing ? (
        <form key={editing.id ?? 'new'} onSubmit={save} className="space-y-2">
          <select name="label" defaultValue={editing.label ?? 'Home'} aria-label="Label" className={input}>
            <option>Home</option><option>Work</option><option>Other</option>
          </select>
          {fields.map(([name, label]) => (
            <input key={name} name={name} placeholder={label} aria-label={label} defaultValue={editing[name]} className={input}
              required={name !== 'building' && name !== 'landmark'} pattern={name === 'pin' ? '[0-9]{6}' : undefined} />
          ))}
          <button className="rounded-full bg-gold-500 text-dark-900 font-bold px-5 py-2">Save address</button>
          <button type="button" className="ml-4 underline" onClick={() => setEditing(null)}>Cancel</button>
        </form>
      ) : (
        <button type="button" className="underline" onClick={() => setEditing({})}>Add new address</button>
      )}
    </div>
  );
}
