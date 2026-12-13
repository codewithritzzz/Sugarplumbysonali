import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabase';
import { contentDefaults, type Section } from '../hooks/useContent';

const sections: Record<Section, [string, string]> = {
  announcement: ['Announcement banner', '/'],
  hero: ['Home page heading', '/'],
  founder: ['Founder details', '/about'],
  contact: ['Contact and social links', '/contact'],
  seo: ['Page search titles and descriptions', '/'],
  branding: ['Logo, favicon and footer', '/'],
  story: ['About page story and photos', '/about'],
  seasonal: ['Seasonal offers', '/'],
  reviews: ['Testimonials', '/'],
  layout: ['Show or hide home sections', '/'],
};

export default function ContentEditor() {
  const [section, setSection] = useState<Section>('announcement');
  const [content, setContent] = useState<Record<string, string | boolean> | null>(null);
  const client = useQueryClient();

  useEffect(() => {
    let current = true;
    setContent(null);
    (async () => {
      const draft = await supabase.from('content_drafts').select('content').eq('section', section).maybeSingle();
      const live = draft.data ? draft : await supabase.from('website_content').select('content').eq('page', 'cms').eq('section', section).maybeSingle();
      const error = draft.error ?? live.error;
      if (error) return toast.error(error.message);
      if (current) setContent({ ...contentDefaults[section], visible: true, ...live.data?.content });
    })();
    return () => { current = false; };
  }, [section]);

  async function upload(key: string, file?: File) {
    if (!file) return;
    const path = `${Date.now()}.${file.name.split('.').pop()}`;
    const { error } = await supabase.storage.from('banners').upload(path, file);
    if (error) return toast.error(error.message);
    const url = supabase.storage.from('banners').getPublicUrl(path).data.publicUrl;
    setContent((c) => c && { ...c, [key]: url });
  }

  async function save(publish: boolean) {
    let { error } = await supabase.from('content_drafts').upsert({ section, content });
    if (!error && publish) {
      ({ error } = await supabase.from('website_content').upsert({ page: 'cms', section, content, is_published: true }, { onConflict: 'page,section' }));
    }
    if (error) return toast.error(error.message);
    client.invalidateQueries({ queryKey: ['content'] });
    toast.success(publish ? 'Published' : 'Draft saved');
  }

  const input = 'w-full rounded-lg border border-gray-300 bg-white text-gray-900 p-2';
  return (
    <section className="mt-10 space-y-3">
      <h2 className="font-playfair text-2xl">Website text</h2>
      <select aria-label="Section" value={section} className={input} onChange={(e) => { setContent(null); setSection(e.target.value as Section); }}>
        {Object.entries(sections).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
      </select>
      {content && Object.keys(contentDefaults[section]).map((key) => (
        <label key={key} className="block capitalize">{key}
          {typeof content[key] === 'boolean' ? (
            <input type="checkbox" className="ml-2" checked={Boolean(content[key])} onChange={(e) => setContent({ ...content, [key]: e.target.checked })} />
          ) : (
            <textarea rows={2} className={input} placeholder="Blank keeps the current one" value={String(content[key])} onChange={(e) => setContent({ ...content, [key]: e.target.value })} />
          )}
          {/image|logo|favicon/i.test(key) && <input type="file" accept="image/*" onChange={(e) => upload(key, e.target.files?.[0])} />}
        </label>
      ))}
      {content && section === 'announcement' && (
        <label className="block"><input type="checkbox" checked={content.visible !== false} onChange={(e) => setContent({ ...content, visible: e.target.checked })} /> Show this section</label>
      )}
      {content && (
        <div className="flex gap-4">
          <button className="underline" onClick={() => save(false)}>Save draft</button>
          <a className="underline" href={`${sections[section][1]}?preview=1`} target="_blank" rel="noreferrer">Preview saved draft</a>
          <button className="rounded-lg bg-gold-500 text-dark-900 font-bold px-4 py-2" onClick={() => save(true)}>Publish</button>
        </div>
      )}
    </section>
  );
}
