import { useEffect } from 'react';
import { useContent } from '../hooks/useContent';

export default function SiteExtras() {
  const banner = useContent('announcement');
  const seo = useContent('seo');
  useEffect(() => {
    if (seo.title) document.title = seo.title;
    if (seo.description) document.querySelector('meta[name="description"]')?.setAttribute('content', seo.description);
  }, [seo.title, seo.description]);
  if (!banner.text || banner.visible === false) return null;
  return <div role="status" className="sticky bottom-0 z-30 bg-gold-500 text-dark-900 text-center font-semibold text-sm px-16 py-2">{banner.text}</div>;
}
