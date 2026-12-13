import { useProducts } from './usePublicData';
import type { Product } from '../types';

export function useShopProducts() {
  const query = useProducts();
  const products: Product[] = (query.data ?? [])
    .filter((p) => p.is_active && !p.is_archived)
    .map((p) => {
      const images = p.product_images ?? [];
      const variants = [...(p.product_variants ?? [])].sort((a, b) => a.sort_order - b.sort_order);
      return {
        ...p,
        price: p.discounted_price ?? p.base_price,
        image: (images.find((i) => i.is_main) ?? images[0])?.url ?? '/sugarplumlogo.jpeg',
        sizes: variants.length
          ? variants.map((v) => ({ label: v.label, multiplier: Number(v.multiplier) }))
          : [{ label: 'Standard', multiplier: 1 }],
        flavors: p.flavors.length ? p.flavors : ['Classic'],
        category: p.categories?.slug ?? '',
        featured: p.is_featured,
      };
    });
  return { ...query, products };
}
