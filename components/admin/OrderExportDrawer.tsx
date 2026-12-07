"use client";

import type { Order, OrderStatus } from "@/lib/orders";
import {
  downloadOrdersPdf,
  filterOrdersByDateRange,
  formatLocalDateInputValue,
} from "@/lib/orders-pdf";
import { Download, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function DateField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2 min-w-0">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-foreground"
      >
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 h-11 sm:h-9 rounded-xl border border-border bg-background px-3 text-sm sm:text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
    </div>
  );
}

/**
 * Responsive order export UI: opens as a bottom drawer on mobile (< sm)
 * and a centered modal on larger screens (sm+).
 */
export default function OrderExportDrawer({
  open,
  onClose,
  orders,
  filterStatus,
}: {
  open: boolean;
  onClose: () => void;
  orders: Order[];
  filterStatus: OrderStatus | "all";
}) {
  const today = formatLocalDateInputValue();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<"day" | "range">("day");
  const [singleDate, setSingleDate] = useState(today);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  useEffect(() => {
    if (open) {
      setMounted(true);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setVisible(true))
      );
    } else {
      setVisible(false);
      const t = setTimeout(() => setMounted(false), 300);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const effectiveStart = mode === "day" ? singleDate : startDate;
  const effectiveEnd = mode === "day" ? singleDate : endDate;
  const isInvalidRange =
    mode === "range" && Boolean(startDate && endDate && startDate > endDate);

  const matchingOrders = useMemo(() => {
    if (!effectiveStart || !effectiveEnd || isInvalidRange) return [];
    return filterOrdersByDateRange(orders, effectiveStart, effectiveEnd);
  }, [orders, effectiveStart, effectiveEnd, isInvalidRange]);

  if (!mounted) return null;

  const handleDownload = () => {
    if (matchingOrders.length === 0 || isInvalidRange) return;
    downloadOrdersPdf({
      orders: matchingOrders,
      startDate: effectiveStart,
      endDate: effectiveEnd,
      statusFilter: filterStatus,
    });
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-50 bg-black/50 transition-opacity duration-300 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Bottom drawer on mobile, centered modal on sm+ */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-orders-title"
        className={`fixed inset-x-0 bottom-0 z-50 w-full max-h-[90dvh] overflow-y-auto rounded-t-2xl border-t border-border bg-background shadow-xl transition-all duration-300 ease-out sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border ${
          visible
            ? "translate-y-0 opacity-100 sm:scale-100"
            : "translate-y-full opacity-0 sm:-translate-y-1/2 sm:scale-95"
        }`}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-foreground/15" />
        </div>

        <div className="px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5">
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <h2
                id="download-orders-title"
                className="text-base font-bold text-foreground"
              >
                Download Orders PDF
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {filterStatus === "all"
                  ? "Includes all order statuses"
                  : `Filtered to ${STATUS_LABELS[filterStatus].toLowerCase()} orders`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close download dialog"
              className="w-8 h-8 rounded-full bg-muted/70 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted mb-5">
            <button
              type="button"
              onClick={() => setMode("day")}
              className={`h-9 sm:h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === "day"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Specific Day
            </button>
            <button
              type="button"
              onClick={() => setMode("range")}
              className={`h-9 sm:h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === "range"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Date Range
            </button>
          </div>

          {/* Date inputs */}
          {mode === "day" ? (
            <div className="mb-5">
              <DateField
                id="export-single-date"
                label="Select date"
                value={singleDate}
                onChange={setSingleDate}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-3 mb-5">
              <DateField
                id="export-start-date"
                label="From"
                value={startDate}
                onChange={setStartDate}
              />
              <DateField
                id="export-end-date"
                label="To"
                value={endDate}
                onChange={setEndDate}
              />
            </div>
          )}

          {/* Match preview / validation */}
          <div className="rounded-xl bg-muted/50 px-3.5 py-3 mb-5 text-xs">
            {isInvalidRange ? (
              <span className="text-rose-600 dark:text-rose-400 font-medium">
                Start date must be on or before end date.
              </span>
            ) : matchingOrders.length === 0 ? (
              <span className="text-muted-foreground">
                No orders found for the selected{" "}
                {mode === "day" ? "day" : "date range"}.
              </span>
            ) : (
              <span className="text-foreground font-medium">
                {matchingOrders.length} order
                {matchingOrders.length !== 1 ? "s" : ""} ready to export
              </span>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 sm:h-9 px-4 sm:px-3.5 rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={matchingOrders.length === 0 || isInvalidRange}
              className="inline-flex items-center justify-center gap-1.5 h-11 sm:h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
