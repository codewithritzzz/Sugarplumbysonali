import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export const contentDefaults = {
  announcement: { text: '' },
  hero: {
    heading: 'Crafted with Love.',
    highlight: 'Baked to Perfection.',
    description: 'Artisan cakes & pastries made fresh, just for you — baked with the finest ingredients and delivered with love.',
  },
  founder: { role: 'Pastry Chef & Founder — SugarPlum', bio: '' },
  contact: {
    phone: '+260778624871',
    email: 'sugarplumbysonali@gmail.com',
    address: '',
    hours: 'Mon–Sat: 9 AM – 8 PM\nSunday: 10 AM – 5 PM',
    instagram: 'https://www.instagram.com/sugarplum_by_sonali',
    youtube: 'https://www.youtube.com/@sugarplumbysonali',
    twitter: 'https://www.x.com/sugarplumbysonali',
  },
  seo: { title: '', description: '' },
};
export type Section = keyof typeof contentDefaults;

// ?preview=1 shows drafts; row security returns them to signed-in admins only
export function useContent<S extends Section>(section: S): (typeof contentDefaults)[S] & { visible?: boolean } {
  const preview = new URLSearchParams(window.location.search).has('preview');
  const { data } = useQuery({
    queryKey: ['content', section, preview],
    queryFn: async () => {
      const table = preview ? 'content_drafts' : 'website_content';
      let query = supabase.from(table).select('content').eq('section', section);
      if (!preview) query = query.eq('page', 'cms');
      const { data, error } = await query.maybeSingle();
      if (error) throw error;
      return data?.content ?? {};
    },
  });
  return { ...contentDefaults[section], ...data };
}
