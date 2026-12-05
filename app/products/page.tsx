import AdminProductsClient from "@/components/admin/AdminProductsClient";
import { getAdminSession } from "@/lib/admin-auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/");
  }

  return <AdminProductsClient />;
}
