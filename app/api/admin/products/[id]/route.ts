import { getAdminSession } from "@/lib/admin-auth";
import { isValidProductImageUrl, sanitizeText } from "@/lib/security";
import { getSupabaseAdmin, isSupabaseServerConfigured } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

interface DbProductRow {
  id: number;
  name: string;
  price: number;
  original_price: number | null;
  category: string;
  image: string;
  images: string[] | null;
  description: string;
  badge: string | null;
  rating: number | string | null;
  reviews_count: number | null;
  is_sold_out: boolean;
}

function mapDbRowToProduct(row: DbProductRow) {
  return {
    id: row.id,
    name: row.name,
    price: row.price,
    originalPrice: row.original_price ?? undefined,
    category: row.category,
    image: row.image,
    images: row.images && row.images.length > 0 ? row.images : [row.image],
    description: row.description,
    badge: row.badge ?? undefined,
    rating: row.rating !== null ? Number(row.rating) : 5.0,
    reviewsCount: row.reviews_count ?? 0,
    isSoldOut: row.is_sold_out,
  };
}

function parseProductId(idStr: string): number | null {
  const num = Number(idStr);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: idStr } = await context.params;
  const id = parseProductId(idStr);
  if (!id) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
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
  const name = sanitizeText(raw.name, 160);
  const category = sanitizeText(raw.category, 60);
  const description = sanitizeText(raw.description, 2000);
  const badge = raw.badge ? sanitizeText(raw.badge, 40) : null;
  const price = Number(raw.price);
  const originalPrice =
    raw.originalPrice !== undefined && raw.originalPrice !== null
      ? Number(raw.originalPrice)
      : null;
  const isSoldOut = Boolean(raw.isSoldOut);

  const rawImages = Array.isArray(raw.images)
    ? raw.images
    : typeof raw.image === "string"
    ? [raw.image]
    : [];

  const images = rawImages
    .filter((img): img is string => typeof img === "string")
    .map((img) => img.trim())
    .filter((img) => isValidProductImageUrl(img))
    .slice(0, 10);

  if (
    !name ||
    !category ||
    !Number.isFinite(price) ||
    price <= 0 ||
    price > 10_000_000 ||
    images.length === 0
  ) {
    return NextResponse.json(
      { error: "Invalid product details or image URLs." },
      { status: 400 }
    );
  }

  if (
    originalPrice !== null &&
    (!Number.isFinite(originalPrice) ||
      originalPrice <= 0 ||
      originalPrice > 10_000_000)
  ) {
    return NextResponse.json(
      { error: "Invalid original price." },
      { status: 400 }
    );
  }

  const roundedPrice = Math.round(price);
  const roundedOriginal =
    originalPrice !== null ? Math.round(originalPrice) : null;

  if (!isSupabaseServerConfigured) {
    return NextResponse.json({
      product: {
        id,
        name,
        price: roundedPrice,
        originalPrice: roundedOriginal ?? undefined,
        category,
        image: images[0],
        images,
        description,
        badge: badge ?? undefined,
        isSoldOut,
      },
    });
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Server database credentials are not configured." },
      { status: 503 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from("products")
    .update({
      name,
      price: roundedPrice,
      original_price: roundedOriginal,
      category,
      image: images[0],
      images,
      description,
      badge,
      is_sold_out: isSoldOut,
    })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to update product in database." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    product: mapDbRowToProduct(data as DbProductRow),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: idStr } = await context.params;
  const id = parseProductId(idStr);
  if (!id) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  if (!isSupabaseServerConfigured) {
    return NextResponse.json({ success: true });
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Server database credentials are not configured." },
      { status: 503 }
    );
  }

  const { error } = await supabaseAdmin.from("products").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: "Failed to delete product." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
