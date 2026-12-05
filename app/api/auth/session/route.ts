import { getAdminSession } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json(
    {
      authenticated: Boolean(session),
      email: session?.email ?? null,
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
}
