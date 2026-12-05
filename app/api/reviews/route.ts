import defaultProducts from "@/data/products.json";
import { checkRateLimit, getClientIp, sanitizeText } from "@/lib/security";
import {
  getSupabaseAdmin,
  getSupabaseAnonServer,
  isSupabaseServerConfigured,
} from "@/lib/supabase-server";
import { Product } from "@/types/product";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`review:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many reviews submitted. Please try again later." },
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
  const productId = raw.productId;
  const author = sanitizeText(raw.author, 80);
  const comment = sanitizeText(raw.comment, 1000);
  const rating = raw.rating;

  if (
    typeof productId !== "number" ||
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !author ||
    !comment ||
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return NextResponse.json(
      { error: "Please provide a valid rating (1-5), name, and review comment." },
      { status: 400 }
    );
  }

  if (!isSupabaseServerConfigured) {
    const exists = (defaultProducts as Product[]).some((p) => p.id === productId);
    if (!exists) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json(
      {
        review: {
          id: `r-${Date.now()}`,
          productId,
          author,
          rating,
          comment,
          date: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  }

  const supabase = getSupabaseAdmin() ?? getSupabaseAnonServer();
  if (!supabase) {
    return NextResponse.json(
      { error: "Database service unavailable." },
      { status: 503 }
    );
  }

  const { data: prod } = await supabase
    .from("products")
    .select("id")
    .eq("id", productId)
    .maybeSingle();

  if (!prod) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      product_id: productId,
      author,
      rating,
      comment,
    })
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Failed to save review." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      review: {
        id: data.id,
        productId: data.product_id,
        author: data.author,
        rating: data.rating,
        comment: data.comment,
        date: data.created_at,
      },
    },
    { status: 201 }
  );
}
