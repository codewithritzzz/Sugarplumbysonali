import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type {
  Category,
  Product,
  GalleryImage,
  GalleryRow,
  GalleryCategory,
  Testimonial,
  CustomizationOption,
  DeliverySlot,
  BusinessSettings,
  BrandingSettings,
} from '../types';

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*, product_images(*), product_variants(*), categories(name, slug)')
    .order('display_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Product[];
}

export function useProducts() {
  return useQuery({ queryKey: ['products'], queryFn: fetchProducts });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Category[];
    },
  });
}

export function useGallery() {
  return useQuery({
    queryKey: ['gallery'],
    queryFn: async (): Promise<GalleryImage[]> => {
      const { data, error } = await supabase
        .from('gallery')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as GalleryRow[]).map((g) => ({
        id: g.id,
        src: g.src,
        alt: g.alt_text,
        category: g.category_slug,
      }));
    },
  });
}

export function useGalleryCategories() {
  return useQuery({
    queryKey: ['gallery_categories'],
    queryFn: async (): Promise<GalleryCategory[]> => {
      const { data, error } = await supabase
        .from('gallery_categories')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as GalleryCategory[];
    },
  });
}

export function useTestimonials() {
  return useQuery({
    queryKey: ['testimonials'],
    queryFn: async (): Promise<Testimonial[]> => {
      const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Testimonial[];
    },
  });
}

export function useCustomizationOptions() {
  return useQuery({
    queryKey: ['customization_options'],
    queryFn: async (): Promise<CustomizationOption[]> => {
      const { data, error } = await supabase
        .from('customization_options')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as CustomizationOption[];
    },
  });
}

export function useDeliverySlots() {
  return useQuery({
    queryKey: ['delivery_slots'],
    queryFn: async (): Promise<DeliverySlot[]> => {
      const { data, error } = await supabase
        .from('delivery_slots')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as DeliverySlot[];
    },
  });
}

export function useSiteSettings<T>(key: string, fallback: T) {
  return useQuery({
    queryKey: ['site_settings', key],
    queryFn: async (): Promise<T> => {
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', key)
        .maybeSingle();
      if (error) throw error;
      return (data?.value as T) ?? fallback;
    },
    placeholderData: fallback as any,
  });
}

export const defaultBusinessSettings: BusinessSettings = {
  deliveryEnabled: true,
  pickupEnabled: true,
  deliveryFee: 0,
  minOrderValue: 0,
  freeDeliveryThreshold: 0,
  dailyOrderCapacity: 20,
  advanceBookingDays: 2,
  ordersSuspended: false,
  whatsappNumber: '919999999999',
  supportEmail: 'sugarplumbysonali@gmail.com',
  supportPhone: '+260778624871',
  address: '',
  hours: '',
  mapEmbedUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  twitterUrl: '',
  paymentInstructions: '',
};

export function useBusinessSettings() {
  return useSiteSettings<BusinessSettings>('business', defaultBusinessSettings);
}

export const defaultBrandingSettings: BrandingSettings = {
  logoUrl: '/sugarplumlogo.jpeg',
  brandName: 'Sugar Plum by Sonali',
  tagline: 'Artisan cakes & pastries, baked with love.',
  footerDescription: '',
};

export function useBrandingSettings() {
  return useSiteSettings<BrandingSettings>('branding', defaultBrandingSettings);
}

export interface WebsiteSection {
  page: string;
  section: string;
  content: Record<string, any>;
  is_published: boolean;
}

export function useWebsiteSections(page: string) {
  return useQuery({
    queryKey: ['website_content', page],
    queryFn: async (): Promise<Record<string, WebsiteSection>> => {
      const { data, error } = await supabase
        .from('website_content')
        .select('*')
        .eq('page', page);
      if (error) throw error;
      const map: Record<string, WebsiteSection> = {};
      for (const row of (data ?? []) as WebsiteSection[]) {
        if (row.is_published) map[row.section] = row;
      }
      return map;
    },
  });
}

// Compute the effective price for a product/variant pair (mirrors server logic)
export function computeUnitPrice(product: Product, variantLabel: string): number {
  const base = product.discounted_price ?? product.base_price;
  const variant = product.product_variants?.find((v) => v.label === variantLabel);
  if (!variant) return base;
  return variant.price_override ?? Math.round(base * Number(variant.multiplier));
}
