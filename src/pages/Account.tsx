import Addresses from '../components/Addresses';
import Wishlist from '../components/Wishlist';
import MyOrders from '../components/MyOrders';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, NavLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

type Profile = { id: string; full_name: string; phone: string; designation: string; avatar_url: string; address?: string; birthday?: string | null; anniversary?: string | null; marketing_opt_in?: boolean };
const input = 'w-full rounded-lg border border-gray-300 bg-white text-gray-900 p-2';
const button = 'rounded-full bg-gold-500 text-dark-900 font-bold px-5 py-2';

export default function Account() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [problem, setProblem] = useState('');
  const navigate = useNavigate();
  const { tab = 'profile' } = useParams();

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return navigate('/login');
      const { data: row, error } = await supabase.from('profiles').select('*').eq('id', data.session.user.id).maybeSingle();
      setUser(data.session.user);
      if (error) setProblem(error.message);
      else setProfile(row ?? { id: data.session.user.id, full_name: '', phone: '', designation: '', avatar_url: '' });
    };
    load();
  }, [navigate]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get('avatar') as File;
    let avatar_url = profile!.avatar_url;
    if (file.size) {
      const path = `${profile!.id}/${Date.now()}.${file.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('avatars').upload(path, file);
      if (error) return toast.error(error.message);
      avatar_url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
    }
    const next = { ...profile!, full_name: String(f.get('full_name')), phone: String(f.get('phone')), designation: String(f.get('designation') ?? profile!.designation), birthday: String(f.get('birthday')) || null, anniversary: String(f.get('anniversary')) || null, avatar_url: f.has('removeAvatar') ? '' : avatar_url };
    const { error } = await supabase.from('profiles').upsert(next);
    if (error) return toast.error(error.message);
    setProfile(next);
    toast.success('Profile saved');
  }

  async function setPreference(marketing_opt_in: boolean) {
    const { error } = await supabase.from('profiles').update({ marketing_opt_in }).eq('id', profile!.id);
    if (error) return toast.error(error.message);
    setProfile({ ...profile!, marketing_opt_in });
  }

  async function requestDeletion() {
    if (!window.confirm('Ask us to delete your account?')) return;
    const { error } = await supabase.from('deletion_requests').insert({});
    if (error) return toast.error(error.code === '23505' ? 'You have already requested this.' : error.message);
    toast.success('Request received. We will contact you by email.');
  }

  async function changeEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { error } = await supabase.auth.updateUser({ email: String(new FormData(form).get('email')) });
    if (error) return toast.error(error.message);
    form.reset();
    toast.success('Check your email to confirm the change.');
  }

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const { error } = await supabase.auth.updateUser({ password: String(new FormData(form).get('password')) });
    if (error) return toast.error(error.message);
    form.reset();
    toast.success('Password changed');
  }

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 max-w-md mx-auto space-y-6 dark:text-cream-100">
      <h1 className="font-playfair text-3xl">My Account</h1>
      {user && <p>Signed in as {user.email}</p>}
      {problem && <p className="text-red-600">Profile details didn’t load: {problem}</p>}
      <Link to="/products" className="underline block">Browse our cakes</Link>
      <nav className="flex flex-wrap gap-2">
        {['profile', 'addresses', 'orders', 'wishlist', 'settings'].map((t) => (
          <NavLink key={t} to={`/account/${t}`} className={`rounded-full border border-gold-500 px-3 py-1 capitalize ${tab === t ? 'bg-gold-500 text-dark-900 font-bold' : ''}`}>{t}</NavLink>
        ))}
      </nav>
      {tab === 'profile' && <>
      {profile && (
        <form id="profile" onSubmit={save} className="space-y-3">
          {profile.avatar_url && <img src={profile.avatar_url} alt="" className="w-20 h-20 rounded-full object-cover" />}
          <input name="full_name" required defaultValue={profile.full_name} placeholder="Full name" aria-label="Full name" className={input} />
          <input name="phone" defaultValue={profile.phone} placeholder="Contact number" aria-label="Contact number" className={input} />
          {profile.designation && <input name="designation" defaultValue={profile.designation} aria-label="Designation" className={input} />}
          <label className="block">Birthday (optional)<input name="birthday" type="date" defaultValue={profile.birthday ?? ''} className={input} /></label>
          <label className="block">Anniversary (optional)<input name="anniversary" type="date" defaultValue={profile.anniversary ?? ''} className={input} /></label>
          {profile.avatar_url && <label className="block"><input name="removeAvatar" type="checkbox" /> Remove picture</label>}
          <input name="avatar" type="file" accept="image/*" aria-label="Profile picture" />
          <button className={button}>Save profile</button>
        </form>
      )}
      <form onSubmit={changeEmail} className="space-y-3">
        <input name="email" type="email" required placeholder="New email address" aria-label="New email address" className={input} />
        <button className={button}>Change email</button>
      </form>
      </>}
      {tab === 'addresses' && <Addresses />}
      {tab === 'orders' && user && <MyOrders userId={user.id} />}
      {tab === 'wishlist' && <Wishlist />}
      {tab === 'settings' && profile && <>
        <label className="block"><input type="checkbox" checked={!!profile.marketing_opt_in} onChange={(e) => setPreference(e.target.checked)} /> Email me offers and promotions</label>
      <form id="password" onSubmit={changePassword} className="space-y-3">
        <input name="password" type="password" required minLength={8} placeholder="New password" aria-label="New password" className={input} />
        <button className={button}>Change password</button>
      </form>
        <button className="underline block text-red-600" onClick={requestDeletion}>Request account deletion</button>
      </>}
      <Link to="/admin" className="underline mr-4">Admin dashboard</Link>
      <button className="underline" onClick={async () => { await supabase.auth.signOut(); navigate('/login'); }}>Log out</button>
    </div>
  );
}
