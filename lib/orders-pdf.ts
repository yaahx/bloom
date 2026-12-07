import type { Order, OrderStatus } from "@/lib/orders";
import { formatKES } from "@/lib/utils";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

/** Format a Date as `YYYY-MM-DD` in the browser's local timezone. */
export function formatLocalDateInputValue(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDayBoundary(
  dateStr: string,
  boundary: "start" | "end"
): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt =
    boundary === "start"
      ? new Date(year, month, day, 0, 0, 0, 0)
      : new Date(year, month, day, 23, 59, 59, 999);
  const ms = dt.getTime();
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Filter orders whose `createdAt` falls within `[startDate, endDate]`
 * inclusive, evaluated in the local browser timezone.
 */
export function filterOrdersByDateRange(
  orders: Order[],
  startDate: string,
  endDate: string
): Order[] {
  const startMs = parseLocalDayBoundary(startDate, "start");
  const endMs = parseLocalDayBoundary(endDate, "end");
  if (startMs === null || endMs === null || startMs > endMs) {
    return [];
  }

  return orders.filter((order) => {
    const createdMs = new Date(order.createdAt).getTime();
    return !Number.isNaN(createdMs) && createdMs >= startMs && createdMs <= endMs;
  });
}

function formatReadableDay(dateStr: string): string {
  const ms = parseLocalDayBoundary(dateStr, "start");
  if (ms === null) return dateStr;
  return new Date(ms).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatStatusLabel(status: OrderStatus | "all"): string {
  if (status === "all") return "All";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

/**
 * Generate and download a PDF table of the provided orders.
 */
export function downloadOrdersPdf(options: {
  orders: Order[];
  startDate: string;
  endDate: string;
  statusFilter: OrderStatus | "all";
}): void {
  const { orders, startDate, endDate, statusFilter } = options;
  const isSingleDay = startDate === endDate;

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  });

  const periodLabel = isSingleDay
    ? `Date: ${formatReadableDay(startDate)}`
    : `Period: ${formatReadableDay(startDate)} – ${formatReadableDay(endDate)}`;

  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);

  doc.setFontSize(16);
  doc.setTextColor(20, 20, 20);
  doc.text("Denim Hub — Orders Report", 40, 42);

  doc.setFontSize(10);
  doc.setTextColor(95, 95, 95);
  doc.text(
    `${periodLabel}   |   Status: ${formatStatusLabel(statusFilter)}   |   Orders: ${orders.length}   |   Total: ${formatKES(totalRevenue)}`,
    40,
    60
  );

  const rows = orders.map((order) => {
    const created = new Date(order.createdAt).toLocaleString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const customer = [
      order.customerName,
      order.customerPhone || order.customerEmail,
    ]
      .filter(Boolean)
      .join("\n");

    const itemsSummary = order.items
      .map((item) => `${item.name} ×${item.quantity}`)
      .join("\n");

    return [
      order.orderNumber,
      created,
      customer,
      order.shippingAddress,
      itemsSummary,
      formatStatusLabel(order.status),
      formatKES(order.total),
    ];
  });

  autoTable(doc, {
    startY: 76,
    head: [
      [
        "Order #",
        "Date",
        "Customer",
        "Ship To",
        "Items",
        "Status",
        "Total",
      ],
    ],
    body: rows,
    foot: [
      [
        "",
        "",
        "",
        "",
        "",
        `Total (${orders.length})`,
        formatKES(totalRevenue),
      ],
    ],
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      valign: "top",
      textColor: [30, 30, 30],
    },
    headStyles: {
      fillColor: [24, 24, 27],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    footStyles: {
      fillColor: [244, 244, 245],
      textColor: [20, 20, 20],
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 85, fontStyle: "bold" },
      1: { cellWidth: 95 },
      2: { cellWidth: 120 },
      3: { cellWidth: 135 },
      4: { cellWidth: 170 },
      5: { cellWidth: 68 },
      6: { cellWidth: 85, halign: "right" },
    },
    margin: { left: 40, right: 40 },
  });

  const fileName = isSingleDay
    ? `orders-${startDate}.pdf`
    : `orders-${startDate}_to_${endDate}.pdf`;

  doc.save(fileName);
}
