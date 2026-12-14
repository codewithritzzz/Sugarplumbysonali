import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';

type View = 'login' | 'signup' | 'otp' | 'code' | 'forgot' | 'verified';
const input = 'w-full rounded-xl border border-cream-300 dark:border-dark-600 bg-cream-50 dark:bg-dark-700 text-dark-900 dark:text-cream-100 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-gold-400 [&:user-invalid]:border-red-500';
const titles: Record<View, string> = { login: 'Welcome back', signup: 'Create your account', otp: 'Email me a code', code: 'Enter your code', forgot: 'Reset password', verified: 'Email verification successful' };

export default function Login() {
  const [admin, setAdmin] = useState(false);
  const [view, setView] = useState<View>(() => (new URLSearchParams(location.search).has('verify') ? 'code' : 'login'));
  // The link in the confirmation email is /login?verify=<email>
  const [email, setEmail] = useState(() => new URLSearchParams(location.search).get('verify') ?? '');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [codeLogin, setCodeLogin] = useState(false); // false = confirming a new account
  const navigate = useNavigate();
  const from: string = useLocation().state?.from ?? '/account';
  const [remember, setRemember] = useState(localStorage.getItem('sp-remember') !== '0');
  const strength = [password.length >= 8, /[A-Z]/.test(password), /\d/.test(password), /\W/.test(password)].filter(Boolean).length;

  const [wait, setWait] = useState(0); // seconds before another code can be requested
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setWait(60);
    const { error } = codeLogin
      ? await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })
      : await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${location.origin}/account` } });
    if (error) toast.error(error.message);
    else toast.success('A new code is on its way. Use the latest email.');
  }

  // Already signed in: go to the account instead of showing the form again
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate('/account', { replace: true }); });
  }, [navigate]);

  async function finish() {
    await supabase.rpc('claim_invite');
    const { data } = await supabase.auth.getUser();
    const { data: row } = await supabase.from('admin_users').select('id').eq('id', data.user!.id).maybeSingle();
    if (admin && !row) toast.error('This account has no admin access.');
    navigate(admin && row ? '/admin' : from);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (view === 'signup' && password !== f.confirm) return toast.error('Passwords do not match.');
    setBusy(true);
    localStorage.setItem('sp-remember', remember ? '1' : '0');
    try {
      if (view === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await finish();
      } else if (view === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${location.origin}/account`,
            data: { full_name: f.full_name, phone: f.phone, designation: f.designation, business_name: f.business_name },
          },
        });
        if (error) throw error;
        if (data.session) await finish();
        else { setCodeLogin(false); setView('code'); toast.success('Check your email for the code or link.'); }
      } else if (view === 'otp') {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
        if (error) throw error;
        setCodeLogin(true);
        setView('code');
      } else if (view === 'code') {
        const { error } = await supabase.auth.verifyOtp({ email, token: f.code.trim(), type: 'email' });
        if (error) throw error;
        if (codeLogin) await finish();
        else {
          await supabase.rpc('claim_invite'); // gives invited staff their access
          await supabase.auth.signOut();
          setPassword('');
          setView('verified');
        }
      } else if (view === 'verified') {
        setView('login');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/account/settings` });
        if (error) throw error;
        toast.success('If that account exists, a reset link is on its way.');
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const field = (name: string, label: string, type = 'text', value?: string) => (
    <input name={name} type={type} placeholder={label} aria-label={label} defaultValue={value} required className={input} />
  );
  const link = (to: View, label: string) => <button type="button" className="underline mr-4" onClick={() => setView(to)}>{label}</button>;

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 flex items-center justify-center">
      <div className="w-full max-w-4xl grid md:grid-cols-2 rounded-3xl overflow-hidden shadow-2xl border border-cream-300 dark:border-dark-600 bg-white dark:bg-dark-800">
      <aside className="hidden md:flex flex-col items-center justify-center text-center bg-dark-900 text-gold-500 p-10">
        <img src="/sugarplumlogo.jpeg" alt="" className="w-32 h-32 rounded-full mb-4" />
        <p className="font-playfair text-3xl">SUGAR PLUM</p>
        <p className="font-playfair italic text-cream-100">by Sonali</p>
        <p className="mt-6 text-sm text-cream-200">Track your orders, save addresses and keep your favourite cakes close.</p>
      </aside>
      <motion.form key={`${admin}${view}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="space-y-4 p-6 sm:p-10 dark:text-cream-100">
        <div className="flex rounded-full bg-cream-200 dark:bg-dark-700 p-1 text-sm">
          {[false, true].map((a) => (
            <button key={String(a)} type="button" aria-pressed={admin === a} onClick={() => { setAdmin(a); setView('login'); }}
              className={`flex-1 rounded-full py-2 transition-colors ${admin === a ? 'bg-gold-500 text-dark-900 font-bold' : ''}`}>
              Login as {a ? 'Admin' : 'User'}
            </button>
          ))}
        </div>
        <h1 className="font-playfair text-3xl">{titles[view]}</h1>
        {view === 'verified' && <p role="status">Your account is ready. You can log in now.</p>}
        {admin && view === 'signup' && <p className="text-sm">You need an invitation from the owner for this email.</p>}
        {view === 'signup' && <>
          {field('full_name', 'Full name')}
          {field('phone', admin ? 'Contact number' : 'Mobile number', 'tel')}
          {admin && field('business_name', 'Business name', 'text', 'Sugar Plum by Sonali')}
          {admin && field('designation', 'Designation')}
        </>}
        {view !== 'code' && view !== 'verified' && <span className="relative block"><Mail size={18} aria-hidden className="absolute left-4 top-3 text-gray-500" /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" aria-label="Email address" className={`${input} pl-11`} /></span>}
        {view === 'code' && field('code', 'Code from your email')}
        {(view === 'login' || view === 'signup') && <>
          <span className="relative block"><Lock size={18} aria-hidden className="absolute left-4 top-3 text-gray-500" /><input type={show ? 'text' : 'password'} required minLength={view === 'signup' ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Password" className={`${input} pl-11`} /></span>
          {view === 'login' && <label className="block text-sm"><input type="checkbox" checked={remember} onChange={() => setRemember(!remember)} /> Remember me</label>}
          <label className="block text-sm"><input type="checkbox" checked={show} onChange={() => setShow(!show)} /> Show password</label>
        </>}
        {view === 'signup' && <>
          <p className="text-sm">Password strength: {['Weak', 'Weak', 'Fair', 'Good', 'Strong'][strength]}</p>
          <input name="confirm" type={show ? 'text' : 'password'} required placeholder="Confirm password" aria-label="Confirm password" className={input} />
          {!admin && <label className="block text-sm"><input type="checkbox" required /> I accept the <a href="/terms" target="_blank" rel="noreferrer" className="underline">Terms &amp; Conditions</a></label>}
        </>}
        <button disabled={busy} className="w-full rounded-full bg-gradient-to-r from-gold-500 to-yellow-200 text-dark-900 font-bold py-2 disabled:opacity-50">
          {busy ? 'Please wait…' : { login: 'Secure login', signup: 'Sign up', otp: 'Send code', code: 'Verify', forgot: 'Send reset link', verified: 'Login Now' }[view]}
        </button>
        {view === 'login' && (
          <button type="button" onClick={() => setView('signup')}
            className="w-full rounded-full border-2 border-gold-500 py-2 hover:bg-gold-500 hover:text-dark-900 transition-colors">
            New user? <span className="font-bold">Sign Up</span>
          </button>
        )}
        {view === 'code' && (
          <button type="button" onClick={resend} disabled={wait > 0 || !email} className="block underline text-sm disabled:opacity-50">
            {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
          </button>
        )}
        <div className="text-sm">
          {view === 'login' ? <>{link('forgot', 'Forgot password')}{!admin && link('otp', 'Login with email code')}</> : link('login', 'Back to login')}
        </div>
      </motion.form>
      </div>
    </div>
  );
}
