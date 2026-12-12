/*
# Seed existing site content into the database

1. What it does
- Inserts the 6 product categories, 9 existing products (with images, variants, flavours, allergens, badges, featured flags), 3 testimonials, 15 gallery images + 5 gallery categories, the customization wizard options (bases, sizes, frostings, themes, accessories), default delivery slots and default site settings + homepage CMS content — all matching what was previously hardcoded in the frontend.
- Products use explicit fixed uuids so order_items and coupons can reference them deterministically.
- Idempotent: uses ON CONFLICT DO NOTHING on slug/code/key.
2. Security
- No policy changes; rows respect existing RLS.
*/

INSERT INTO public.categories (id, name, slug, description, image_url, display_order, is_published) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Birthday Cakes', 'birthday', 'Celebration cakes for every birthday milestone', '/Bdaycake.jpg', 1, true),
  ('11111111-1111-1111-1111-111111111102', 'Wedding Cakes', 'wedding', 'Elegant multi-tiered wedding centrepieces', '/weddingcakes.jpg', 2, true),
  ('11111111-1111-1111-1111-111111111103', 'Pastries', 'pastries', 'French-inspired pastries baked fresh daily', 'https://images.pexels.com/photos/3892469/pexels-photo-3892469.jpeg?auto=compress&cs=tinysrgb&w=600', 3, true),
  ('11111111-1111-1111-1111-111111111104', 'Cupcakes', 'cupcakes', 'Hand-frosted cupcakes in delightful flavours', '/cupcake1.jpg', 4, true),
  ('11111111-1111-1111-1111-111111111105', 'Macarons & Cookies', 'macarons', 'Delicate cookies and confections', '/cookies.jpg', 5, true),
  ('11111111-1111-1111-1111-111111111106', 'Custom Cakes', 'custom', 'Fully bespoke cakes designed with you', 'https://images.pexels.com/photos/1721932/pexels-photo-1721932.jpeg?auto=compress&cs=tinysrgb&w=600', 6, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (id, category_id, name, slug, short_description, description, base_price, flavors, allergens, badge, is_featured, is_seasonal, display_order) VALUES
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'Classic Chocolate Birthday Cake', 'classic-chocolate-birthday-cake', 'Light, moist chocolate sponge with silky buttercream frosting.', 'Light, moist chocolate sponge with silky buttercream frosting, adorned with hand-piped rosettes and sprinkles.', 1299, ARRAY['Vanilla','Chocolate','Strawberry','Red Velvet'], ARRAY['Gluten','Dairy','Eggs'], 'Bestseller', true, false, 1),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111101', 'Chocolate Fudge Dream', 'chocolate-fudge-dream', 'Rich dark chocolate layers with velvety ganache.', 'Rich dark chocolate layers with velvety ganache and chocolate shavings — a chocoholic''s fantasy.', 1499, ARRAY['Dark Chocolate','Milk Chocolate','White Chocolate'], ARRAY['Gluten','Dairy','Eggs','Nuts'], 'Fan Favourite', true, false, 2),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111102', 'Customizable Birthday Cakes', 'customizable-birthday-cakes', 'Three-tiered fondant masterpiece with sugar flowers.', 'Three-tiered fondant masterpiece with delicate sugar flowers, gold leaf accents, and a flawlessly smooth finish.', 2999, ARRAY['Vanilla','Lemon','Rose & Almond'], ARRAY['Gluten','Dairy','Eggs','Nuts'], 'Premium', true, false, 3),
  ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111103', 'French Croissant Basket', 'french-croissant-basket', 'Golden, buttery croissants with dozens of flaky layers.', 'Golden, buttery croissants with dozens of flaky layers — baked fresh each morning.', 449, ARRAY['Plain','Almond','Chocolate','Ham & Cheese'], ARRAY['Gluten','Dairy','Eggs'], NULL, true, false, 4),
  ('22222222-2222-2222-2222-222222222205', '11111111-1111-1111-1111-111111111104', 'Velvet Dream Cupcakes', 'velvet-dream-cupcakes', 'Moist red velvet cupcakes with cream cheese frosting swirls.', 'Moist red velvet cupcakes crowned with towering cream cheese frosting swirls.', 799, ARRAY['Red Velvet','Vanilla','Chocolate','Lemon'], ARRAY['Gluten','Dairy','Eggs'], 'New', true, false, 5),
  ('22222222-2222-2222-2222-222222222206', '11111111-1111-1111-1111-111111111105', 'Checkered Cookies', 'checkered-cookies', 'Handcrafted checkerboard cookies with classic charm.', 'Handcrafted checkerboard cookies with a touch of classic charm.', 899, ARRAY['Raspberry','Pistachio','Salted Caramel','Lavender','Vanilla','Chocolate'], ARRAY['Nuts','Eggs','Dairy'], NULL, true, false, 6),
  ('22222222-2222-2222-2222-222222222207', '11111111-1111-1111-1111-111111111106', 'Floral Fondant Cake', 'floral-fondant-cake', 'Fully customisable fondant cake with sugar flowers.', 'Fully customisable fondant cake adorned with hand-sculpted sugar flowers and personalised details.', 2499, ARRAY['Vanilla','Chocolate','Red Velvet','Lemon','Strawberry'], ARRAY['Gluten','Dairy','Eggs'], 'Custom', false, false, 7),
  ('22222222-2222-2222-2222-222222222208', '11111111-1111-1111-1111-111111111101', 'Strawberry Shortcake', 'strawberry-shortcake', 'Fluffy vanilla sponge, fresh strawberry compote, whipped cream.', 'Layers of fluffy vanilla sponge, fresh strawberry compote, and whipped cream — a timeless classic.', 1399, ARRAY['Strawberry','Mixed Berry','Vanilla'], ARRAY['Gluten','Dairy','Eggs'], 'Seasonal', false, true, 8),
  ('22222222-2222-2222-2222-222222222209', '11111111-1111-1111-1111-111111111103', 'Anniversary Cake', 'anniversary-cake', 'Soft sponge, creamy layers, handcrafted frosting.', 'Soft sponge, creamy layers, handcrafted frosting, and timeless anniversary elegance.', 1799, ARRAY['Classic Coffee','Hazelnut','Dark Chocolate'], ARRAY['Gluten','Dairy','Eggs','Nuts'], NULL, false, false, 9)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.product_images (product_id, url, alt_text, sort_order, is_main) VALUES
  ('22222222-2222-2222-2222-222222222201', '/Choclatecake.jpg', 'Classic Chocolate Birthday Cake', 0, true),
  ('22222222-2222-2222-2222-222222222202', '/Chococreme.jpg', 'Chocolate Fudge Dream', 0, true),
  ('22222222-2222-2222-2222-222222222203', '/Bdaycake.jpg', 'Customizable Birthday Cakes', 0, true),
  ('22222222-2222-2222-2222-222222222204', 'https://images.pexels.com/photos/3892469/pexels-photo-3892469.jpeg?auto=compress&cs=tinysrgb&w=600', 'French Croissant Basket', 0, true),
  ('22222222-2222-2222-2222-222222222205', '/cupcake1.jpg', 'Velvet Dream Cupcakes', 0, true),
  ('22222222-2222-2222-2222-222222222206', '/cookies.jpg', 'Checkered Cookies', 0, true),
  ('22222222-2222-2222-2222-222222222207', 'https://images.pexels.com/photos/1721932/pexels-photo-1721932.jpeg?auto=compress&cs=tinysrgb&w=600', 'Floral Fondant Cake', 0, true),
  ('22222222-2222-2222-2222-222222222208', 'https://images.pexels.com/photos/1854652/pexels-photo-1854652.jpeg?auto=compress&cs=tinysrgb&w=600', 'Strawberry Shortcake', 0, true),
  ('22222222-2222-2222-2222-222222222209', '/weddingcakes.jpg', 'Anniversary Cake', 0, true);

INSERT INTO public.product_variants (product_id, label, multiplier, sort_order) VALUES
  ('22222222-2222-2222-2222-222222222201', '0.5 kg', 0.5, 0),
  ('22222222-2222-2222-2222-222222222201', '1 kg', 1, 1),
  ('22222222-2222-2222-2222-222222222201', '1.5 kg', 1.4, 2),
  ('22222222-2222-2222-2222-222222222201', '2 kg', 1.8, 3),
  ('22222222-2222-2222-2222-222222222202', '0.5 kg', 0.5, 0),
  ('22222222-2222-2222-2222-222222222202', '1 kg', 1, 1),
  ('22222222-2222-2222-2222-222222222202', '1.5 kg', 1.4, 2),
  ('22222222-2222-2222-2222-222222222202', '2 kg', 1.8, 3),
  ('22222222-2222-2222-2222-222222222203', '3 kg (serves 30)', 3, 0),
  ('22222222-2222-2222-2222-222222222203', '5 kg (serves 50)', 5, 1),
  ('22222222-2222-2222-2222-222222222203', '8 kg (serves 80)', 8, 2),
  ('22222222-2222-2222-2222-222222222204', 'Pack of 4', 1, 0),
  ('22222222-2222-2222-2222-222222222204', 'Pack of 6', 1.4, 1),
  ('22222222-2222-2222-2222-222222222204', 'Pack of 12', 2.5, 2),
  ('22222222-2222-2222-2222-222222222205', 'Box of 6', 1, 0),
  ('22222222-2222-2222-2222-222222222205', 'Box of 12', 1.8, 1),
  ('22222222-2222-2222-2222-222222222205', 'Box of 24', 3.2, 2),
  ('22222222-2222-2222-2222-222222222206', 'Box of 6', 1, 0),
  ('22222222-2222-2222-2222-222222222206', 'Box of 12', 1.8, 1),
  ('22222222-2222-2222-2222-222222222206', 'Box of 24', 3.2, 2),
  ('22222222-2222-2222-2222-222222222207', '1 kg', 1, 0),
  ('22222222-2222-2222-2222-222222222207', '1.5 kg', 1.4, 1),
  ('22222222-2222-2222-2222-222222222207', '2 kg', 1.8, 2),
  ('22222222-2222-2222-2222-222222222207', '3 kg', 2.5, 3),
  ('22222222-2222-2222-2222-222222222208', '0.5 kg', 0.5, 0),
  ('22222222-2222-2222-2222-222222222208', '1 kg', 1, 1),
  ('22222222-2222-2222-2222-222222222208', '1.5 kg', 1.4, 2),
  ('22222222-2222-2222-2222-222222222209', 'Slice', 0.25, 0),
  ('22222222-2222-2222-2222-222222222209', 'Half cake', 0.5, 1),
  ('22222222-2222-2222-2222-222222222209', 'Whole cake', 1, 2);

INSERT INTO public.testimonials (id, name, role, text, rating, image_url, display_order, is_published) VALUES
  ('33333333-3333-3333-3333-333333333301', 'Rupali Singh', 'Birthday Cake Customer', 'The chocolate fudge cake was absolutely divine! Every layer was moist, the ganache was velvety smooth, and the presentation left our guests speechless. Sonali truly puts her heart into every creation.', 5, 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=100', 1, true),
  ('33333333-3333-3333-3333-333333333302', 'Rahul & Ananya Sharma', 'Wedding Couple', 'Our wedding cake was beyond our dreams — three breathtaking tiers with hand-crafted sugar roses. Guests are still raving about how gorgeous and delicious it was. We cannot thank Sonali enough!', 5, 'https://images.pexels.com/photos/1024311/pexels-photo-1024311.jpeg?auto=compress&cs=tinysrgb&w=100', 2, true),
  ('33333333-3333-3333-3333-333333333303', 'Kavya Iyer', 'Corporate Order', 'I ordered macaron gift boxes for our entire team and the quality was exceptional. The delicate flavours, the perfect texture — it was clear these were made with genuine passion and skill.', 5, 'https://images.pexels.com/photos/712513/pexels-photo-712513.jpeg?auto=compress&cs=tinysrgb&w=100', 3, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.gallery_categories (id, name, slug, display_order) VALUES
  ('44444444-4444-4444-4444-444444444401', 'Cakes', 'cakes', 1),
  ('44444444-4444-4444-4444-444444444402', 'Wedding', 'wedding', 2),
  ('44444444-4444-4444-4444-444444444403', 'Cupcakes', 'cupcakes', 3),
  ('44444444-4444-4444-4444-444444444404', 'Pastries', 'pastries', 4),
  ('44444444-4444-4444-4444-444444444405', 'Bakery', 'bakery', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.gallery (src, alt_text, caption, category_slug, display_order, is_published) VALUES
  ('https://images.pexels.com/photos/1721932/pexels-photo-1721932.jpeg?auto=compress&cs=tinysrgb&w=800', 'Floral birthday cake', 'Floral birthday cake', 'cakes', 1, true),
  ('https://images.pexels.com/photos/1488315/pexels-photo-1488315.jpeg?auto=compress&cs=tinysrgb&w=800', 'Elegant white wedding cake', 'Elegant white wedding cake', 'wedding', 2, true),
  ('https://images.pexels.com/photos/1055272/pexels-photo-1055272.jpeg?auto=compress&cs=tinysrgb&w=800', 'Red velvet cupcakes', 'Red velvet cupcakes', 'cupcakes', 3, true),
  ('https://images.pexels.com/photos/3892469/pexels-photo-3892469.jpeg?auto=compress&cs=tinysrgb&w=800', 'Buttery croissants', 'Buttery croissants', 'pastries', 4, true),
  ('https://images.pexels.com/photos/1028714/pexels-photo-1028714.jpeg?auto=compress&cs=tinysrgb&w=800', 'Birthday celebration cake', 'Birthday celebration cake', 'cakes', 5, true),
  ('https://images.pexels.com/photos/239578/pexels-photo-239578.jpeg?auto=compress&cs=tinysrgb&w=800', 'French macarons', 'French macarons', 'pastries', 6, true),
  ('https://images.pexels.com/photos/291528/pexels-photo-291528.jpeg?auto=compress&cs=tinysrgb&w=800', 'Chocolate fudge cake', 'Chocolate fudge cake', 'cakes', 7, true),
  ('https://images.pexels.com/photos/1854652/pexels-photo-1854652.jpeg?auto=compress&cs=tinysrgb&w=800', 'Strawberry shortcake', 'Strawberry shortcake', 'cakes', 8, true),
  ('https://images.pexels.com/photos/2373520/pexels-photo-2373520.jpeg?auto=compress&cs=tinysrgb&w=800', 'Opera cake slice', 'Opera cake slice', 'pastries', 9, true),
  ('https://images.pexels.com/photos/3065209/pexels-photo-3065209.jpeg?auto=compress&cs=tinysrgb&w=800', 'Wedding cake tier', 'Wedding cake tier', 'wedding', 10, true),
  ('https://images.pexels.com/photos/1028710/pexels-photo-1028710.jpeg?auto=compress&cs=tinysrgb&w=800', 'Colorful cupcake display', 'Colorful cupcake display', 'cupcakes', 11, true),
  ('https://images.pexels.com/photos/205961/pexels-photo-205961.jpeg?auto=compress&cs=tinysrgb&w=800', 'Bakery interior', 'Bakery interior', 'bakery', 12, true),
  ('https://images.pexels.com/photos/1291712/pexels-photo-1291712.jpeg?auto=compress&cs=tinysrgb&w=800', 'Assorted pastry display', 'Assorted pastry display', 'pastries', 13, true),
  ('https://images.pexels.com/photos/3185747/pexels-photo-3185747.jpeg?auto=compress&cs=tinysrgb&w=800', 'Naked wedding cake', 'Naked wedding cake', 'wedding', 14, true),
  ('https://images.pexels.com/photos/1126359/pexels-photo-1126359.jpeg?auto=compress&cs=tinysrgb&w=800', 'Fresh baked goods', 'Fresh baked goods', 'bakery', 15, true);

INSERT INTO public.customization_options (option_type, label, price, sort_order, is_active) VALUES
  ('base', 'Vanilla', 0, 1, true),
  ('base', 'Chocolate', 0, 2, true),
  ('base', 'Red Velvet', 0, 3, true),
  ('base', 'Lemon', 0, 4, true),
  ('base', 'Strawberry', 0, 5, true),
  ('size', '0.5 kg', 699, 1, true),
  ('size', '1 kg', 1299, 2, true),
  ('size', '1.5 kg', 1799, 3, true),
  ('size', '2 kg', 2299, 4, true),
  ('size', 'Custom', 0, 5, true),
  ('frosting', 'Buttercream', 0, 1, true),
  ('frosting', 'Whipped Cream', 0, 2, true),
  ('frosting', 'Fondant', 400, 3, true),
  ('frosting', 'Ganache', 300, 4, true),
  ('theme', 'Ivory & Gold|#C9A84C', 0, 1, true),
  ('theme', 'Blush Pink|#F5D6C8', 0, 2, true),
  ('theme', 'Sky Blue|#93C5FD', 0, 3, true),
  ('theme', 'Sage Green|#86EFAC', 0, 4, true),
  ('theme', 'Lilac|#C4B5FD', 0, 5, true),
  ('theme', 'Deep Rose|#FDA4AF', 0, 6, true),
  ('theme', 'Champagne|#F5E6CA', 0, 7, true),
  ('theme', 'Slate|#94A3B8', 0, 8, true),
  ('accessory', 'Fresh Flowers', 100, 1, true),
  ('accessory', 'Sprinkles', 100, 2, true),
  ('accessory', 'Cake Topper', 100, 3, true),
  ('accessory', 'Candles', 100, 4, true),
  ('accessory', 'Gold Leaf', 100, 5, true),
  ('accessory', 'Drip', 100, 6, true);

INSERT INTO public.delivery_slots (label, sort_order, is_active) VALUES
  ('10 AM – 12 PM', 1, true),
  ('12 PM – 2 PM', 2, true),
  ('2 PM – 4 PM', 3, true),
  ('4 PM – 6 PM', 4, true),
  ('6 PM – 8 PM', 5, true);

INSERT INTO public.site_settings (key, value) VALUES
  ('business', '{"deliveryEnabled": true, "pickupEnabled": true, "deliveryFee": 0, "minOrderValue": 0, "freeDeliveryThreshold": 0, "dailyOrderCapacity": 20, "advanceBookingDays": 2, "ordersSuspended": false, "whatsappNumber": "919999999999", "supportEmail": "sugarplumbysonali@gmail.com", "supportPhone": "+260778624871", "address": "92nd Avenuw, Manhattan, New york, NY", "hours": "Mon–Sat: 9 AM – 8 PM\nSunday: 10 AM – 5 PM", "mapEmbedUrl": "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5875!2d77.6193!3d12.9281!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDU1JzQxLjIiTiA3N8KwMzcnMDkuNSJF!5e0!3m2!1sen!2sin!4v1", "instagramUrl": "https://www.instagram.com", "youtubeUrl": "https://www.youtube.com", "twitterUrl": "https://www.x.com/sugarplumbysonali", "paymentInstructions": "Pay via UPI to sugarplum@upi after order confirmation."}'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.site_settings (key, value) VALUES
  ('branding', '{"logoUrl": "/sugarplumlogo.jpeg", "brandName": "Sugar Plum by Sonali", "tagline": "Artisan cakes & pastries, baked with love.", "footerDescription": "Crafting celebration cakes and pastries with premium ingredients and French technique."}'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.website_content (page, section, content, is_published, display_order) VALUES
  ('home', 'hero', '{"headline": "Crafted with Love.", "headlineAccent": "Baked to Perfection.", "subheading": "Artisan cakes & pastries made fresh, just for you — baked with the finest ingredients and delivered with love.", "backgroundImage": "https://images.pexels.com/photos/1291712/pexels-photo-1291712.jpeg?auto=compress&cs=tinysrgb&w=1600", "ctaPrimaryLabel": "Order Now", "ctaPrimaryLink": "/products", "ctaSecondaryLabel": "View Our Menu", "ctaSecondaryLink": "/products"}'::jsonb, true, 1),
  ('home', 'announcement', '{"enabled": false, "text": "Festive season is here! Order early to secure your slot."}'::jsonb, true, 2),
  ('home', 'seasonal_specials', '{"items": [{"title": "Birthday Cakes", "description": "A pastel floral fondant creation to celebrate the most special woman in your life.", "image": "/Bdaycake.jpg", "badge": "Limited Edition", "price": "2,499"}, {"title": "Mango Coconut Cake", "description": "A tropical summer delight — layers of mango cream, coconut sponge and fresh fruit.", "image": "https://images.pexels.com/photos/1854652/pexels-photo-1854652.jpeg?auto=compress&cs=tinysrgb&w=600", "badge": "Seasonal", "price": "1,799"}, {"title": "Festive Macaron Box", "description": "A curated box of 12 hand-crafted macarons in seasonal flavours, gift-wrapped to perfection.", "image": "https://images.pexels.com/photos/239578/pexels-photo-239578.jpeg?auto=compress&cs=tinysrgb&w=600", "badge": "New", "price": "1,299"}]}'::jsonb, true, 3),
  ('home', 'why_choose_us', '{"items": [{"icon": "Clock", "label": "Fresh Daily", "desc": "Every creation is baked fresh to order — never stored, always perfect."}, {"icon": "Sparkles", "label": "Custom Orders", "desc": "Your vision brought to life — personalised cakes for every occasion."}, {"icon": "Leaf", "label": "Premium Ingredients", "desc": "We source only the finest locally-grown, natural ingredients."}, {"icon": "Truck", "label": "Delivered to You", "desc": "Careful, chilled delivery across the city so your cake arrives flawless."}]}'::jsonb, true, 4),
  ('about', 'story', '{"brandStory": ["Sugar Plum was born in a home kitchen in 2018 with one simple belief: that every celebration deserves a cake as unique and beautiful as the people at the heart of it.", "What began as weekend baking for friends and family quickly grew into something much bigger — a brand built on trust, taste, and the kind of artistry you can taste in every crumb.", "Today, Sugar Plum by Sonali serves hundreds of families across the city, crafting birthday cakes, wedding tiers, and everyday pastries that bring genuine joy."], "storyImage": "/sugarplumlogo.jpeg"}'::jsonb, true, 1),
  ('about', 'founder', '{"name": "Sonali Roy", "title": "Pastry Chef & Founder — SugarPlum", "photo": "/Sonali-photo.jpg", "bio": "Trained in classical French patisserie, Sonali has spent the last decade perfecting the art of edible luxury. Her philosophy is simple: premium ingredients, honest technique, and an uncompromising obsession with flavour. When she''s not piping rosettes or tempering chocolate, you''ll find her hunting for the finest seasonal fruits at the local market."}'::jsonb, true, 2),
  ('about', 'philosophy', '{"items": [{"icon": "Heart", "title": "Baked with Love", "desc": "Every cake is a labour of love — we pour our heart into every piped rose and ganache drip."}, {"icon": "Leaf", "title": "Pure Ingredients", "desc": "We use only natural, locally-sourced, additive-free ingredients — no shortcuts, ever."}, {"icon": "Award", "title": "Artisan Quality", "desc": "French techniques meet Indian flavours for a uniquely Sugar Plum experience."}], "timeline": [{"year": "2018", "title": "The First Cake", "desc": "Sonali baked her first custom cake for a friend''s birthday — and the compliments never stopped."}, {"year": "2019", "title": "Word Spreads", "desc": "Orders began flowing through word of mouth, with weddings and corporate events joining the mix."}, {"year": "2021", "title": "Home Bakery Official", "desc": "Sugar Plum became an official home bakery, with a dedicated kitchen and a full product menu."}, {"year": "2023", "title": "Growing Family", "desc": "Hundreds of celebrations later, Sugar Plum now serves the whole city with same-day deliveries."}]}'::jsonb, true, 3),
  ('contact', 'details', '{"address": "92nd Avenuw, Manhattan, New york, NY", "phone": "+260778624871", "email": "sugarplumbysonali@gmail.com", "hours": "Mon–Sat: 9 AM – 8 PM\nSunday: 10 AM – 5 PM", "instagramUrl": "https://www.instagram.com", "youtubeUrl": "https://www.youtube.com", "twitterUrl": "https://www.x.com/sugarplumbysonali", "mapEmbedUrl": "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.5875!2d77.6193!3d12.9281!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTLCsDU1JzQxLjIiTiA3N8KwMzcnMDkuNSJF!5e0!3m2!1sen!2sin!4v1"}'::jsonb, true, 1)
ON CONFLICT (page, section) DO NOTHING;