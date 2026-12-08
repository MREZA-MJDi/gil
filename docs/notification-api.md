# Notification inbox integration contract (not implemented on server)
All routes under /admin/api/notification-inbox must use the existing authenticated admin guard and tenant/permission scoping. Laravel database notifications are recommended. Never trust user IDs supplied by clients. Use database UUIDs and read_at; derive unread_count from the same authorized recipient query. Responses should be private/no-store.
- GET /count: {"unread_count":0}
- GET ?filter=all|unread&page=1: {"unread_count":0,"items":[],"has_more":false}. Sort newest first with stable ID tie-break, paginate 15. Item fields: id (UUID string), title, body, read_at (nullable ISO timestamp), created_at_label (localized), page (optional allowed module key).
- POST /{id}/read: mark only current recipient's notification read, idempotently; return {"unread_count":0}.
- POST /read-all: mark only current recipient's notifications read; return {"unread_count":0}.
- Produce notifications after successful transactions for new orders, low-stock threshold crossings, reservations, payment failures and other authorized business events. Deduplicate using event/recipient keys. No demo records. Existing legacy alert polling remains separate; reconcile during backend integration to prevent duplicate alerts.
