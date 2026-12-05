import AdminOrdersClient from "@/components/admin/AdminOrdersClient";
import { getAdminSession } from "@/lib/admin-auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/");
  }

  return <AdminOrdersClient />;
}
