# Order chat — integration contract

## Current status
Customer screens and transport are implemented in the source. The official backend returned HTTP 404 / NOT_FOUND for `GET /customer/orders/probe/chat` on 2026-11-24. No merchant app or official backend source is present in this repository. Consequently, live sending, merchant replies and persistent storage are **not yet active or verified**. Do not present local/demo messages as saved conversations.

## Business flow
- Keep checkout notes on the existing order. Chat opens only after order creation and receipt by the store; it never participates in checkout, quoting, payment or rider assignment.
- One private conversation per order, accessible to that customer and authorized staff of that order's store/pharmacy. Assignment to a rider does not close chat; actual pickup does.
- Permit text until pickup; afterwards preserve history as read-only (including delivered/cancelled orders). For customer pickup, close at actual handover/completion. Unknown statuses fail closed.
- Merchants can ask about missing items or propose alternatives. A chat reply alone must NOT replace medicine, change items, charges or delivery fees. Any order change uses a separate explicitly confirmed and audited order-change flow.
- Do not pause order execution while awaiting a chat response. Unapproved replacements must never be applied automatically.

## Customer HTTP contract
Use the customer's existing bearer token and response envelope `{ ok: true, data: ... }`.

`GET /customer/orders/:orderId/chat?limit=40&before=<opaque cursor>`

```json
{
  "orderId": "order_123",
  "orderStatus": "preparing",
  "receivedByStore": true,
  "canSend": true,
  "storeName": "Store name",
  "notes": "Existing checkout notes",
  "messages": [],
  "nextCursor": null,
  "unreadCount": 0
}
```

Messages are returned chronologically; the initial page contains the most recent 40, `before` retrieves older pages. Return current metadata even when fetching history.

`POST /customer/orders/:orderId/chat`
Header: `Idempotency-Key: <clientMessageId>`
Body: `{ "text": "...", "clientMessageId": "<random UUID>" }`
Return only after the message is committed durably:

```json
{
  "id": "message_123",
  "orderId": "order_123",
  "sender": "customer",
  "text": "Message text",
  "createdAt": "2026-11-24T02:11:00.000Z",
  "readAt": null,
  "clientMessageId": "<same UUID>"
}
```

`POST /customer/orders/:orderId/chat/read`
Body: `{ "lastMessageId": "message_123" }`. Advance that participant's read cursor monotonically only over messages in the same conversation. Return 204 or `{ ok: true, data: null }`.

## Merchant and support implementation (official backend)
- Implement equivalent merchant order-chat GET/POST/read operations using the merchant's existing auth and server-verified store membership, never customer-supplied merchant/store IDs.
- Add a conversation action to the merchant/pharmacy order details and an unread count to incoming orders. Show original notes and order items beside history. Replies use `sender: "merchant"`, assigned on the server.
- Support gets read-only, paginated history by order ID only after server verification of a dedicated support permission; audit each support access. No public transcript URLs.
- Send direct FCM after durable commit: data `{ "type": "order_chat", "orderId": "..." }`. Notification body should be generic, not prescription/message text. Send to the other participant's active devices only; detached/logout devices must not receive it. Customer notification taps already open `/order-chat/:id`.

## Persistence and security
- Use the official backend database. Conversation contains order ID, customer ID and store ID derived from the order, creation time and closure time. Message contains conversation ID, authenticated actor ID, actor type, client message ID, original text, UTC timestamp and read state.
- Enforce unique `(conversation_id, actor_id, client_message_id)`; a repeated key with identical text returns the same committed message, a changed payload returns 409.
- Verify order ownership/store membership on EVERY history, send and read request. Reject foreign/nonexistent orders without exposing their existence. Never trust UI `canSend`, sender, store ID, timestamps or a JWT decoded without signature verification.
- Atomically check order state and commit the message, serialized with pickup/handover transitions; a racing send after pickup returns 409 and refreshes read-only history. Writable statuses: pending/accepted/preparing/ready/assigned AND receivedByStore. All other/unknown statuses are read-only.
- Validate plain-text messages (trimmed nonempty, max 2000 characters), bounded pagination, opaque order-bound cursors and request sizes. Rate-limit by authenticated user and conversation. Render plain text, no HTML.
- Messages are append-only to participants; no edit/delete APIs. Preserve timestamps and original notes for disputes, encrypt storage/backups, restrict exports, and define retention with the owner's privacy policy before production. Never log message text, bearer tokens or medicine details.
- FCM failures must not roll back messages or orders; use an outbox/retry worker. No local Cloud identity substitute for official customer/merchant accounts.

## Release acceptance
Keep the root `shared/` directory alongside `mobile/` when packaging customer source; `mobile/metro.config.js` includes its pure contracts without importing preview UI or dependencies.

1. Two actual accounts (customer and store staff): order with notes → store receives it → merchant writes → customer notification opens that order → reply is read back on both sides.
2. Close/reopen app and verify full history and older pages persist; ensure failed sends retain the draft and retry creates exactly one message.
3. Verify pickup races, delivered/cancelled read-only access, and no ordering/payment delays when chat is down.
4. Account A cannot read/send/mark-read order B; another store and rider cannot access it. Support access is permission-checked and audited.
5. Check Arabic/English, keyboard, back button and cold notification launch on devices, then rebuild APK/AAB; old binaries do not gain this feature.