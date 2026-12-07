# ADR-0001: Client-Side Orders Pagination and PDF Export

## Status

Accepted

## Context

The admin `/orders` page (`AdminOrdersClient`) supports two persistence backends: Supabase (when configured) and a `localStorage` fallback (`bloom_orders`) when Supabase is not configured. Previously, all orders were rendered in a single list with status filtering only. We need to add pagination (10 orders per page) and PDF export for a specific day or date range.

## Decision

1. **Client-side pagination (10 orders per page)**: `AdminOrdersClient` slices the status-filtered `orders` array rather than adding server-side `page`/`limit` query parameters to `GET /api/orders`.
2. **Client-side PDF generation (`jspdf` + `jspdf-autotable`)**: PDF tables are generated in the browser from the loaded orders, respecting the active status filter and using local browser timezone boundaries for single-day and inclusive date-range selection.

## Consequences

- Both Supabase and `localStorage` fallback modes behave identically without duplicating pagination or PDF rendering logic on the server.
- If order volume grows into the thousands, pagination and export can be migrated to server-side endpoints (`GET /api/orders?page=&limit=` and a streaming export route) without changing the user-facing UX.
