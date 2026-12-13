import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface IncomingItem {
  productId: string;
  variantLabel: string;
  quantity: number;
  flavor?: string;
  message?: string;
}

interface IncomingOrder {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress?: string;
  deliveryType: "delivery" | "pickup";
  scheduledDate?: string;
  scheduledTime?: string;
  cakeMessage?: string;
  customization?: Record<string, unknown>;
  couponCode?: string;
  paymentMethod: string;
  items: IncomingItem[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body: IncomingOrder = await req.json();

    const name = String(body.customerName ?? "").trim();
    const email = String(body.customerEmail ?? "").trim();
    const phone = String(body.customerPhone ?? "").trim();
    if (!name || !email || !phone) {
      return new Response(JSON.stringify({ error: "Name, email and phone are required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return new Response(JSON.stringify({ error: "Please enter a valid email address." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (body.deliveryType !== "delivery" && body.deliveryType !== "pickup") {
      return new Response(JSON.stringify({ error: "Invalid delivery type." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return new Response(JSON.stringify({ error: "Your cart is empty." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    for (const item of body.items) {
      if (!item.productId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) {
        return new Response(JSON.stringify({ error: "Invalid cart item." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Business settings
    const { data: settingsRow } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "business")
      .maybeSingle();
    const settings = settingsRow?.value ?? {};
    if (settings.ordersSuspended === true) {
      return new Response(JSON.stringify({ error: "Online ordering is temporarily paused. Please try again later." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (body.deliveryType === "delivery" && settings.deliveryEnabled === false) {
      return new Response(JSON.stringify({ error: "Delivery is currently unavailable. Please choose pickup." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (body.deliveryType === "pickup" && settings.pickupEnabled === false) {
      return new Response(JSON.stringify({ error: "Pickup is currently unavailable. Please choose delivery." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const fail = (error: string, status = 400) =>
      new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const done = (result: object) =>
      new Response(JSON.stringify(result), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    // A retry of an order that already exists returns that order
    const findOrder = async () =>
      (await supabase.from("orders").select("order_number, total").eq("request_id", body.requestId).maybeSingle()).data;
    if (!body.quote) {
      if (!body.requestId) return fail("Please refresh the page and try again.");
      const existing = await findOrder();
      if (existing) return done({ orderNumber: existing.order_number, total: existing.total });
      if (body.paymentMethod !== "cod" || settings.codEnabled === false) return fail("That payment method is not available.");
    }
    if (settings.guestCheckoutEnabled === false) {
      const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
      const { data: auth } = await supabase.auth.getUser(token);
      if (!auth?.user) return fail("Please sign in to check out.", 401);
    }
    const pins = String(settings.serviceablePins ?? "").split(",").map((p) => p.trim()).filter(Boolean);
    if (body.deliveryType === "delivery") {
      if (!/^[0-9]{6}$/.test(body.pin ?? "")) return fail("Enter a 6-digit PIN code.");
      if (pins.length && !pins.includes(body.pin)) return fail("Sorry, we don't deliver to that PIN code yet.");
    }
    const slots = String(settings.timeSlots || "10:00-13:00, 13:00-16:00, 16:00-19:00").split(",").map((x) => x.trim());
    const minDate = new Date(Date.now() + 5.5 * 3600e3 + Number(settings.leadDays ?? 1) * 864e5).toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.scheduledDate ?? "") || body.scheduledDate < minDate) return fail(`Choose a date from ${minDate}.`);
    if (!slots.includes(body.scheduledTime)) return fail("Choose an available time slot.");

    // Validate each item against the live catalogue: availability + server-side price
    let subtotal = 0;
    const lineItems: {
      productId: string;
      productName: string;
      variantLabel: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
      flavor?: string;
      message?: string;
    }[] = [];

    for (const item of body.items) {
      const { data: product, error: prodErr } = await supabase
        .from("products")
        .select("id, name, base_price, discounted_price, is_active, is_archived, is_sold_out")
        .eq("id", item.productId)
        .maybeSingle();
      if (prodErr || !product) {
        return new Response(JSON.stringify({ error: "One of the products in your cart is no longer available." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (product.is_archived || !product.is_active) {
        return new Response(JSON.stringify({ error: `${product.name} is no longer available.` }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (product.is_sold_out) {
        return new Response(JSON.stringify({ error: `${product.name} is sold out.` }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let unitPrice = product.discounted_price ?? product.base_price;
      let variantLabel = item.variantLabel ?? "";
      if (variantLabel) {
        const { data: variant } = await supabase
          .from("product_variants")
          .select("label, multiplier, price_override")
          .eq("product_id", product.id)
          .eq("label", variantLabel)
          .maybeSingle();
        if (variant) {
          unitPrice = variant.price_override ?? Math.round((product.discounted_price ?? product.base_price) * Number(variant.multiplier));
        } else {
          // "Standard" means the product has no sizes. Any other unknown label is a removed size.
          if (variantLabel !== "Standard") {
            return new Response(JSON.stringify({ error: `${product.name} is no longer available in ${variantLabel}` }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          variantLabel = "";
        }
      }

      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      lineItems.push({
        productId: product.id,
        productName: product.name,
        variantLabel,
        unitPrice,
        quantity: item.quantity,
        lineTotal,
        flavor: item.flavor,
        message: item.message,
      });
    }

    // Coupon validation (server-side)
    let discount = 0;
    let appliedCoupon: string | null = null;
    if (body.couponCode) {
      const code = String(body.couponCode).trim().toUpperCase();
      const { data: coupon } = await supabase
        .from("coupons")
        .select("id, code, discount_type, discount_value, min_order, starts_at, expires_at, usage_limit, used_count, is_active")
        .eq("code", code)
        .maybeSingle();
      if (!coupon || !coupon.is_active) {
        return new Response(JSON.stringify({ error: "That coupon code is not valid." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const now = Date.now();
      if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
        return new Response(JSON.stringify({ error: "That coupon is not active yet." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
        return new Response(JSON.stringify({ error: "That coupon has expired." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
        return new Response(JSON.stringify({ error: "That coupon has reached its usage limit." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (subtotal < (coupon.min_order ?? 0)) {
        return new Response(JSON.stringify({ error: `That coupon requires a minimum order of Rs ${coupon.min_order}.` }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      discount = coupon.discount_type === "percent"
        ? Math.round((subtotal * coupon.discount_value) / 100)
        : coupon.discount_value;
      discount = Math.min(discount, subtotal);
      appliedCoupon = coupon.code;

    }

    const deliveryFeeSetting = Number(settings.deliveryFee ?? 0);
    const freeThreshold = Number(settings.freeDeliveryThreshold ?? 0);
    let deliveryFee = 0;
    if (body.deliveryType === "delivery") {
      deliveryFee = freeThreshold > 0 && subtotal >= freeThreshold ? 0 : deliveryFeeSetting;
    }

    const minOrder = Number(settings.minOrderValue ?? 0);
    if (minOrder > 0 && subtotal < minOrder) {
      return new Response(JSON.stringify({ error: `The minimum order value is Rs ${minOrder}.` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tax = Math.round(((subtotal - discount) * Number(settings.taxPercent ?? 0)) / 100);
    const total = Math.max(0, subtotal - discount + deliveryFee + tax);
    if (body.quote) return done({ subtotal, discount, deliveryFee, tax, total });
    if (body.expectedTotal !== total) return fail("Prices have changed. Please review your order again.", 409);

    // Unique order number
    const orderNumber = `SP-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        delivery_address: body.deliveryAddress ?? null,
        delivery_type: body.deliveryType,
        scheduled_date: body.scheduledDate || null,
        scheduled_time: body.scheduledTime || null,
        cake_message: body.cakeMessage ?? null,
        customization: body.customization ?? {},
        subtotal,
        discount,
        delivery_fee: deliveryFee,
        total,
        tax,
        request_id: body.requestId,
        notes: String(body.instructions ?? "").slice(0, 500),
        coupon_code: appliedCoupon,
        payment_method: "cod",
        payment_status: "pending",
        status: "pending",
      })
      .select("id, order_number, total")
      .single();

    if (orderErr?.code === "23505") {
      const existing = await findOrder();
      if (existing) return done({ orderNumber: existing.order_number, total: existing.total });
    }
    if (orderErr || !order) {
      return new Response(JSON.stringify({ error: "We could not place your order. Please try again." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const itemsToInsert = lineItems.map((li) => ({
      order_id: order.id,
      product_id: li.productId,
      product_name: li.productName,
      variant_label: li.variantLabel,
      unit_price: li.unitPrice,
      quantity: li.quantity,
      line_total: li.lineTotal,
    }));
    const { error: itemsErr } = await supabase.from("order_items").insert(itemsToInsert);
    if (itemsErr) {
      console.error("order_items insert failed", itemsErr);
      // Don't keep an order with no items
      await supabase.from("orders").delete().eq("id", order.id);
      return new Response(JSON.stringify({ error: "We could not place your order. Please try again." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Count the coupon only once the order exists
    if (appliedCoupon) {
      const { data: used } = await supabase.from("coupons").select("used_count").eq("code", appliedCoupon).maybeSingle();
      if (used) await supabase.from("coupons").update({ used_count: used.used_count + 1 }).eq("code", appliedCoupon);
    }

    // Email the bakery. A failed alert must never fail the order.
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const alertTo = Deno.env.get("ORDER_ALERT_EMAIL");
    if (resendKey && alertTo) {
      try {
        const text = [
          `New order ${order.order_number}, total Rs ${order.total}`,
          `${name}, ${phone}, ${email}`,
          `${body.deliveryType} ${body.scheduledDate ?? ""} ${body.scheduledTime ?? ""}`,
          body.deliveryType === "delivery" ? body.deliveryAddress ?? "" : "",
          ...lineItems.map((li) => `${li.quantity} x ${li.productName} ${li.variantLabel}`),
          "Open the admin dashboard for flavours and messages.",
        ].join("\n");
        const sent = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: Deno.env.get("ORDER_ALERT_FROM") ?? "Sugar Plum <onboarding@resend.dev>",
            to: [alertTo],
            subject: `New order ${order.order_number}`,
            text,
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (!sent.ok) console.error("order alert failed", sent.status, await sent.text());
      } catch (alertErr) {
        console.error("order alert failed", alertErr);
      }
    }

    return new Response(
      JSON.stringify({ orderNumber: order.order_number, total: order.total }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("create-order error", err);
    return new Response(JSON.stringify({ error: "Something went wrong placing your order. Please try again." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
