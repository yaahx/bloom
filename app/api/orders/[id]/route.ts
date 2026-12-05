import { getAdminSession } from "@/lib/admin-auth";
import { isValidUuid } from "@/lib/security";
import { getSupabaseAdmin, isSupabaseServerConfigured } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

const ALLOWED_STATUSES = new Set([
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const status = (body as { status?: unknown })?.status;
  if (typeof status !== "string" || !ALLOWED_STATUSES.has(status)) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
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
    .from("orders")
    .update({ status })
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to update order status." },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
