# Domain Glossary

Canonical domain terms used across the `bloom` codebase.

## Orders

- **Order**: A customer purchase record (`Order` in `lib/orders.ts`) identified by `id` and human-readable `orderNumber`, containing line `items`, `subtotal`, `shippingFee`, `total` (in KES), `status`, and `createdAt` timestamp.
- **Order Status**: Lifecycle state of an order: `pending`, `confirmed`, `shipped`, `delivered`, or `cancelled`.
- **Orders Page**: The admin-only order management view at `/orders` (`app/orders/page.tsx` -> `components/admin/AdminOrdersClient.tsx`), gated by `getAdminSession()`.
- **Order Export**: A client-generated PDF report containing a table of orders filtered by a single calendar day or inclusive date range (in local browser time) and the active status filter.
