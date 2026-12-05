import { getAdminSession } from "@/lib/admin-auth";
import { sanitizeText } from "@/lib/security";
import { getSupabaseAdmin, isSupabaseServerConfigured } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const name = sanitizeText((body as { name?: unknown })?.name, 60);
  if (!name) {
    return NextResponse.json(
      { error: "Category name is required." },
      { status: 400 }
    );
  }

  if (!isSupabaseServerConfigured) {
    return NextResponse.json({ name }, { status: 201 });
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Server database credentials are not configured." },
      { status: 503 }
    );
  }

  const { error } = await supabaseAdmin
    .from("categories")
    .insert({ name });

  if (error && !error.message.toLowerCase().includes("duplicate")) {
    return NextResponse.json(
      { error: "Failed to create category." },
      { status: 500 }
    );
  }

  return NextResponse.json({ name }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawName: unknown;
  try {
    const body = await request.json();
    rawName = (body as { name?: unknown })?.name;
  } catch {
    const { searchParams } = new URL(request.url);
    rawName = searchParams.get("name");
  }

  const name = sanitizeText(rawName, 60);
  if (!name) {
    return NextResponse.json(
      { error: "Category name is required." },
      { status: 400 }
    );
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

  const { error } = await supabaseAdmin
    .from("categories")
    .delete()
    .eq("name", name);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete category." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
