import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useContent } from '../hooks/useContent';

export default function SiteExtras() {
  const banner = useContent('announcement');
  const seo = useContent('seo') as Record<string, string | boolean>;
  const { favicon } = useContent('branding');
  const page = useLocation().pathname.slice(1) || 'home';
  const title = String(seo[page + 'Title'] || '');
  const description = String(seo[page + 'Description'] || '');
  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]');
    const icon = document.querySelector('link[rel="icon"]');
    const before = [document.title, meta?.getAttribute('content'), icon?.getAttribute('href')];
    if (title) document.title = title;
    if (description) meta?.setAttribute('content', description);
    if (favicon) icon?.setAttribute('href', favicon);
    return () => {
      document.title = before[0]!;
      meta?.setAttribute('content', before[1] ?? '');
      icon?.setAttribute('href', before[2] ?? '');
    };
  }, [title, description, favicon]);
  if (!banner.text || banner.visible === false) return null;
  return <div role="status" className="sticky bottom-0 z-30 bg-gold-500 text-dark-900 text-center font-semibold text-sm px-16 py-2">{banner.text}</div>;
}
