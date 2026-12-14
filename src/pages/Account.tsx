import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, MapPin, Package, Settings, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import MyOrders from '../components/MyOrders';
import Addresses from '../components/Addresses';
import Wishlist from '../components/Wishlist';

type Profile = { id: string; full_name: string; phone: string; designation: string; avatar_url: string; birthday?: string | null; anniversary?: string | null; marketing_opt_in?: boolean };
const input = 'mt-1 w-full rounded-xl border border-cream-300 dark:border-dark-600 bg-cream-50 dark:bg-dark-700 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-gold-400';
const button = 'rounded-full bg-gold-500 text-dark-900 font-bold px-6 py-2.5 hover:opacity-90';
const card = 'rounded-2xl border border-cream-300 dark:border-dark-600 bg-white dark:bg-dark-800 p-5 sm:p-6 space-y-4';
const tabs = [
  ['profile', 'Profile', User], ['addresses', 'Addresses', MapPin], ['orders', 'Orders', Package],
  ['wishlist', 'Wishlist', Heart], ['settings', 'Settings', Settings],
] as const;
const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className={card}><h2 className="font-playfair text-xl">{title}</h2>{children}</section>
);

export default function Account() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [problem, setProblem] = useState('');
  const navigate = useNavigate();
  const { tab = 'profile' } = useParams();

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return navigate('/login', { replace: true });
      const id = data.session.user.id;
      setUser(data.session.user);
      const [row, admin] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
        supabase.from('admin_users').select('id').eq('id', id).maybeSingle(),
      ]);
      setIsAdmin(!!admin.data);
      if (row.error) setProblem(row.error.message);
      else setProfile(row.data ?? { id, full_name: '', phone: '', designation: '', avatar_url: '' });
    };
    load();
  }, [navigate]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get('avatar') as File;
    let avatar_url = f.has('removeAvatar') ? '' : profile!.avatar_url;
    if (file.size) {
      const path = `${profile!.id}/${Date.now()}.${file.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('avatars').upload(path, file);
      if (error) return toast.error(error.message);
      avatar_url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
    }
    const next = {
      ...profile!, avatar_url, full_name: String(f.get('full_name')), phone: String(f.get('phone')),
      designation: String(f.get('designation') ?? profile!.designation),
      birthday: String(f.get('birthday')) || null, anniversary: String(f.get('anniversary')) || null,
    };
    const { error } = await supabase.from('profiles').upsert(next);
    if (error) return toast.error(error.message);
    setProfile(next);
    toast.success('Profile saved');
  }

  async function updateLogin(e: FormEvent<HTMLFormElement>, key: 'email' | 'password') {
    e.preventDefault();
    const form = e.currentTarget;
    const value = String(new FormData(form).get(key));
    const { error } = await supabase.auth.updateUser({ [key]: value });
    if (error) return toast.error(error.message);
    form.reset();
    toast.success(key === 'email' ? 'Check your email to confirm the change.' : 'Password changed');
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

  async function logout() {
    if (!window.confirm('Log out of your account?')) return;
    await supabase.auth.signOut();
    navigate('/login');
  }

  if (!user) return <p className="min-h-screen pt-32 text-center dark:text-cream-100">Loading your account…</p>;
  const field = (name: keyof Profile, label: string, type = 'text') => (
    <label className="block text-sm">{label}<input name={name} type={type} required={name === 'full_name'} defaultValue={String(profile?.[name] ?? '')} className={input} /></label>
  );
  const item = 'flex items-center gap-2 rounded-xl px-4 py-2.5 whitespace-nowrap transition-colors';
  const idle = 'hover:bg-cream-200 dark:hover:bg-dark-700';

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 max-w-6xl mx-auto text-dark-900 dark:text-cream-100">
      <header className="rounded-3xl bg-dark-900 text-cream-100 p-5 sm:p-8 flex items-center gap-4 mb-6">
        {profile?.avatar_url
          ? <img src={profile.avatar_url} alt="" className="w-16 h-16 rounded-full object-cover ring-2 ring-gold-500" />
          : <span className="w-16 h-16 shrink-0 rounded-full bg-gold-500 text-dark-900 grid place-items-center font-playfair text-2xl uppercase">{(profile?.full_name || user.email || '?')[0]}</span>}
        <div className="min-w-0">
          <h1 className="font-playfair text-2xl sm:text-3xl">Hello, {profile?.full_name.split(' ')[0] || 'there'}</h1>
          <p className="text-sm truncate">{user.email}</p>
        </div>
      </header>
      <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)] items-start">
        <nav aria-label="My account" className="flex md:flex-col gap-1 overflow-x-auto md:sticky md:top-24">
          {tabs.map(([key, label, Icon]) => (
            <NavLink key={key} to={`/account/${key}`} className={`${item} ${tab === key ? 'bg-gold-500 text-dark-900 font-bold' : idle}`}><Icon size={18} />{label}</NavLink>
          ))}
          {isAdmin && <Link to="/admin" className={`${item} ${idle}`}><LayoutDashboard size={18} />Admin dashboard</Link>}
          <button onClick={logout} className={`${item} text-red-600 ${idle}`}><LogOut size={18} />Log out</button>
        </nav>
        <main className="space-y-6 min-w-0">
          {problem && <p className="text-red-600">Profile details didn’t load: {problem}</p>}
          {tab === 'profile' && profile && <>
            <Card title="Personal details">
              <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
                {field('full_name', 'Full name')}
                {field('phone', 'Contact number', 'tel')}
                {field('birthday', 'Birthday (optional)', 'date')}
                {field('anniversary', 'Anniversary (optional)', 'date')}
                {profile.designation && field('designation', 'Designation')}
                <label className="block text-sm sm:col-span-2">Profile picture<input name="avatar" type="file" accept="image/*" className="block mt-1" /></label>
                {profile.avatar_url && <label className="text-sm sm:col-span-2"><input name="removeAvatar" type="checkbox" /> Remove picture</label>}
                <div className="sm:col-span-2"><button className={button}>Save changes</button></div>
              </form>
            </Card>
            <Card title="Email address">
              <form onSubmit={(e) => updateLogin(e, 'email')} className="space-y-3">
                <label className="block text-sm">New email<input name="email" type="email" required className={input} /></label>
                <button className={button}>Change email</button>
              </form>
            </Card>
          </>}
          {tab === 'addresses' && <Card title="Saved addresses"><Addresses /></Card>}
          {tab === 'orders' && <div className={card}><MyOrders userId={user.id} /></div>}
          {tab === 'wishlist' && <Card title="Wishlist"><Wishlist /></Card>}
          {tab === 'settings' && <>
            <Card title="Change password">
              <form onSubmit={(e) => updateLogin(e, 'password')} className="space-y-3">
                <label className="block text-sm">New password<input name="password" type="password" required minLength={8} className={input} /></label>
                <button className={button}>Change password</button>
              </form>
            </Card>
            <Card title="Preferences and account">
              {profile && <label className="block"><input type="checkbox" checked={!!profile.marketing_opt_in} onChange={(e) => setPreference(e.target.checked)} /> Email me offers and promotions</label>}
              <button className="underline text-red-600" onClick={requestDeletion}>Request account deletion</button>
            </Card>
          </>}
        </main>
      </div>
    </div>
  );
}
