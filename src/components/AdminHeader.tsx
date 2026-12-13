import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

export default function AdminHeader() {
  const [me, setMe] = useState({ name: '', avatar: '', role: '' });
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const [profile, admin] = await Promise.all([
        supabase.from('profiles').select('full_name, avatar_url').eq('id', data.user.id).maybeSingle(),
        supabase.from('admin_users').select('role').eq('id', data.user.id).maybeSingle(),
      ]);
      setMe({ name: profile.data?.full_name ?? '', avatar: profile.data?.avatar_url ?? '', role: admin.data?.role ?? '' });
    };
    load();
  }, []);

  async function invite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get('email')).trim().toLowerCase();
    const { error } = await supabase.from('admin_invites').insert({ email });
    if (error) return toast.error(error.message);
    form.reset();
    toast.success('Invited. Ask them to sign up as Admin with this email.');
  }

  return (
    <header className="mb-6 space-y-3">
      <div className="flex items-center gap-3">
        {me.avatar && <img src={me.avatar} alt="" className="w-12 h-12 rounded-full object-cover" />}
        <div className="flex-1">
          <p className="font-playfair text-2xl">Welcome{me.name && `, ${me.name.split(' ')[0]}`}!</p>
          <p className="text-sm">Here’s what’s happening with your bakery today. Role: {me.role}</p>
        </div>
        <details className="relative">
          <summary className="cursor-pointer underline">Account</summary>
          <nav className="absolute right-0 z-20 w-44 rounded-lg border bg-white text-gray-900 shadow-lg p-3 space-y-2">
            <Link to="/account#profile" className="block">My profile and edit</Link>
            <Link to="/account#password" className="block">Change password</Link>
            <button className="block" onClick={async () => { await supabase.auth.signOut(); window.location.assign('/login'); }}>Logout</button>
          </nav>
        </details>
      </div>
      {me.role === 'owner' && (
        <form onSubmit={invite} className="flex gap-2">
          <input name="email" type="email" required placeholder="Invite staff by email" aria-label="Staff email" className="flex-1 rounded-lg border p-2 text-gray-900" />
          <button className="underline">Invite</button>
        </form>
      )}
    </header>
  );
}
