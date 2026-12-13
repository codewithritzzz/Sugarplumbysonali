export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  display_order: number;
  is_published: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  label: string;
  multiplier: number;
  price_override: number | null;
  sort_order: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string;
  sort_order: number;
  is_main: boolean;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  base_price: number;
  discounted_price: number | null;
  flavors: string[];
  allergens: string[];
  badge: string | null;
  is_featured: boolean;
  is_seasonal: boolean;
  is_sold_out: boolean;
  is_active: boolean;
  is_archived: boolean;
  seo_title: string | null;
  seo_description: string | null;
  display_order: number;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
  categories?: { name: string; slug: string } | null;
  // display fields filled in by useShopProducts
  price: number;
  image: string;
  sizes: { label: string; multiplier: number }[];
  category: string;
  featured: boolean;
}

export interface GalleryImage {
  id: string;
  src: string;
  alt: string;
  category: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  text: string;
  rating: number;
  image_url: string;
  is_published: boolean;
  display_order: number;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'completed'
  | 'cancelled';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  variant_label: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string | null;
  delivery_type: 'delivery' | 'pickup';
  scheduled_date: string | null;
  scheduled_time: string | null;
  cake_message: string | null;
  customization: Record<string, unknown>;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  coupon_code: string | null;
  payment_method: string;
  payment_status: string;
  status: OrderStatus;
  notes: string | null;
  created_at: string;
  order_items?: OrderItem[];
}

export interface CustomRequest {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  base: string | null;
  size: string | null;
  frosting: string | null;
  message: string | null;
  theme: string | null;
  accessories: string[];
  reference_image_url: string | null;
  delivery_type: string;
  scheduled_date: string | null;
  address: string | null;
  estimated_price: number | null;
  status: 'pending' | 'approved' | 'rejected' | 'converted';
  admin_notes: string | null;
  created_at: string;
}

export interface CustomizationOption {
  id: string;
  option_type: 'base' | 'size' | 'frosting' | 'theme' | 'accessory';
  label: string;
  price: number;
  sort_order: number;
  is_active: boolean;
}

export interface GalleryRow {
  id: string;
  src: string;
  alt_text: string;
  caption: string;
  category_slug: string;
  display_order: number;
  is_published: boolean;
}

export interface GalleryCategory {
  id: string;
  name: string;
  slug: string;
  display_order: number;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order: number;
  starts_at: string | null;
  expires_at: string | null;
  usage_limit: number | null;
  used_count: number;
  is_active: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'responded' | 'archived';
  created_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: 'owner' | 'staff';
  permissions: string[];
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface DeliverySlot {
  id: string;
  label: string;
  sort_order: number;
  is_active: boolean;
}

export interface BusinessSettings {
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  deliveryFee: number;
  minOrderValue: number;
  freeDeliveryThreshold: number;
  dailyOrderCapacity: number;
  advanceBookingDays: number;
  ordersSuspended: boolean;
  whatsappNumber: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  hours: string;
  mapEmbedUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  twitterUrl: string;
  paymentInstructions: string;
}

export interface BrandingSettings {
  logoUrl: string;
  brandName: string;
  tagline: string;
  footerDescription: string;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  selectedFlavor: string;
  selectedSize: string;
  message?: string;
  price: number;
}

export interface LocalOrder {
  id: string;
  items: CartItem[];
  customer: { name: string; email: string; phone: string; address: string };
  deliveryType: 'delivery' | 'pickup';
  scheduledDate: string;
  paymentMethod: string;
  status: string;
  total: number;
  createdAt: string;
}
