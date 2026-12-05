import defaultProducts from "@/data/products.json";
import { getAdminSession } from "@/lib/admin-auth";
import {
  checkRateLimit,
  getClientIp,
  isValidEmail,
  sanitizeText,
} from "@/lib/security";
import {
  getSupabaseAdmin,
  getSupabaseAnonServer,
  isSupabaseServerConfigured,
} from "@/lib/supabase-server";
import { Product } from "@/types/product";
import { randomInt } from "crypto";
import { NextResponse } from "next/server";

interface DbOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  items: Array<{
    id: number;
    name: string;
    price: number;
    image: string;
    quantity: number;
  }>;
  subtotal: number;
  shipping_fee: number;
  total: number;
  notes: string;
  status: string;
  created_at: string;
}

function mapDbOrder(row: DbOrderRow) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    shippingAddress: row.shipping_address,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: row.subtotal,
    shippingFee: row.shipping_fee,
    total: row.total,
    notes: row.notes || "",
    status: row.status || "pending",
    createdAt: row.created_at,
  };
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseServerConfigured) {
    return NextResponse.json(
      { orders: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Server database credentials are not configured." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to load orders." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { orders: (data as DbOrderRow[]).map(mapDbOrder) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`order:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many orders placed. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const raw = body as Record<string, unknown>;
  const customerName = sanitizeText(raw.customerName, 120);
  const customerEmail = sanitizeText(raw.customerEmail, 254).toLowerCase();
  const customerPhone = sanitizeText(raw.customerPhone, 40);
  const shippingAddress = sanitizeText(raw.shippingAddress, 300);
  const notes = sanitizeText(raw.notes, 500);
  const rawItems = raw.items;

  if (
    !customerName ||
    !isValidEmail(customerEmail) ||
    !customerPhone ||
    !shippingAddress ||
    !Array.isArray(rawItems) ||
    rawItems.length === 0 ||
    rawItems.length > 50
  ) {
    return NextResponse.json(
      { error: "Please provide valid customer, shipping, and cart item details." },
      { status: 400 }
    );
  }

  // Merge duplicate product IDs and validate quantities
  const requestedQtyById = new Map<number, number>();
  for (const entry of rawItems) {
    if (!entry || typeof entry !== "object") {
      return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
    }
    const { id, quantity } = entry as { id?: unknown; quantity?: unknown };
    if (
      typeof id !== "number" ||
      !Number.isInteger(id) ||
      id <= 0 ||
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 100
    ) {
      return NextResponse.json(
        { error: "Invalid product ID or quantity." },
        { status: 400 }
      );
    }
    requestedQtyById.set(id, (requestedQtyById.get(id) ?? 0) + quantity);
  }

  const productIds = Array.from(requestedQtyById.keys());
  const dbProductsById = new Map<
    number,
    { id: number; name: string; price: number; image: string; isSoldOut: boolean }
  >();

  if (isSupabaseServerConfigured) {
    const reader = getSupabaseAdmin() ?? getSupabaseAnonServer();
    if (!reader) {
      return NextResponse.json(
        { error: "Order service unavailable." },
        { status: 503 }
      );
    }

    const { data: productsData, error: prodError } = await reader
      .from("products")
      .select("id, name, price, image, is_sold_out")
      .in("id", productIds);

    if (prodError || !productsData) {
      return NextResponse.json(
        { error: "Unable to verify product prices." },
        { status: 500 }
      );
    }

    for (const row of productsData as Array<{
      id: number;
      name: string;
      price: number;
      image: string;
      is_sold_out: boolean;
    }>) {
      dbProductsById.set(row.id, {
        id: row.id,
        name: row.name,
        price: row.price,
        image: row.image,
        isSoldOut: Boolean(row.is_sold_out),
      });
    }
  } else {
    for (const p of defaultProducts as Product[]) {
      dbProductsById.set(p.id, {
        id: p.id,
        name: p.name,
        price: p.price,
        image: p.image,
        isSoldOut: Boolean(p.isSoldOut),
      });
    }
  }

  // Reconstruct verified order items and recalculate totals server-side
  const verifiedItems: Array<{
    id: number;
    name: string;
    price: number;
    image: string;
    quantity: number;
  }> = [];
  let subtotal = 0;

  for (const [productId, quantity] of requestedQtyById.entries()) {
    const prod = dbProductsById.get(productId);
    if (!prod) {
      return NextResponse.json(
        { error: "One or more items in your cart are no longer available." },
        { status: 400 }
      );
    }
    if (prod.isSoldOut) {
      return NextResponse.json(
        { error: `"${prod.name}" is currently out of stock.` },
        { status: 400 }
      );
    }
    if (!Number.isFinite(prod.price) || prod.price <= 0) {
      return NextResponse.json(
        { error: "Invalid product pricing detected." },
        { status: 400 }
      );
    }

    verifiedItems.push({
      id: prod.id,
      name: prod.name,
      price: prod.price,
      image: prod.image,
      quantity,
    });
    subtotal += prod.price * quantity;
  }

  const shippingFee = 0;
  const total = subtotal + shippingFee;
  const orderNumber = `BLM-${randomInt(100000, 1000000)}`;

  if (!isSupabaseServerConfigured) {
    return NextResponse.json(
      {
        order: {
          id: `ord-${Date.now()}`,
          orderNumber,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          items: verifiedItems,
          subtotal,
          shippingFee,
          total,
          notes,
          status: "pending",
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Server database credentials are not configured." },
      { status: 503 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .insert({
      order_number: orderNumber,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      shipping_address: shippingAddress,
      items: verifiedItems,
      subtotal,
      shipping_fee: shippingFee,
      total,
      notes,
      status: "pending",
    })
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Could not place order. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { order: mapDbOrder(data as DbOrderRow) },
    { status: 201 }
  );
}
