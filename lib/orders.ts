import { isSupabaseConfigured } from "@/lib/supabase";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  id: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  notes: string;
  status: OrderStatus;
  createdAt: string;
}

const LOCAL_ORDERS_KEY = "bloom_orders";

export async function createOrderInDb(input: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  items: Array<{ id: number; quantity: number }>;
  notes: string;
}): Promise<{ order: Order | null; error?: string }> {
  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        shippingAddress: input.shippingAddress,
        items: input.items.map((item) => ({
          id: item.id,
          quantity: item.quantity,
        })),
        notes: input.notes,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.order) {
      return {
        order: null,
        error: data?.error || "Could not place order.",
      };
    }

    const createdOrder = data.order as Order;

    if (!isSupabaseConfigured && typeof window !== "undefined") {
      try {
        const existing: Order[] = JSON.parse(
          localStorage.getItem(LOCAL_ORDERS_KEY) || "[]"
        );
        localStorage.setItem(
          LOCAL_ORDERS_KEY,
          JSON.stringify([createdOrder, ...existing])
        );
      } catch {
        // ignore
      }
    }

    return { order: createdOrder };
  } catch {
    return { order: null, error: "Network error while placing order." };
  }
}

export async function fetchOrders(): Promise<{
  orders: Order[];
  error?: string;
}> {
  try {
    const res = await fetch("/api/orders", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        orders: [],
        error: data?.error || "Unauthorized",
      };
    }

    if (!isSupabaseConfigured && typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(LOCAL_ORDERS_KEY);
        return { orders: stored ? (JSON.parse(stored) as Order[]) : [] };
      } catch {
        return { orders: [] };
      }
    }

    return { orders: Array.isArray(data?.orders) ? (data.orders as Order[]) : [] };
  } catch {
    return { orders: [], error: "Could not load orders." };
  }
}

export async function updateOrderStatusInDb(
  id: string,
  status: OrderStatus
): Promise<{ error?: string }> {
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: data?.error || "Could not update order status." };
    }

    if (!isSupabaseConfigured && typeof window !== "undefined") {
      try {
        const existing: Order[] = JSON.parse(
          localStorage.getItem(LOCAL_ORDERS_KEY) || "[]"
        );
        const updated = existing.map((o) =>
          o.id === id ? { ...o, status } : o
        );
        localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }

    return {};
  } catch {
    return { error: "Network error while updating order." };
  }
}
