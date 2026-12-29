# Razorpay Checkout and API Flow

This guide explains the local Razorpay Test Mode checkout, the backend files
that implement it, how the browser, API, Razorpay, and MongoDB work together,
and what must change before a production launch.

## 1. Architecture at a glance

```text
Browser: razorpay-checkout-web (Next.js storefront)
  1. GET /payments/items
        |
        v
MongoDB: catalog_items --> API returns current items and prices
  2. POST /payments/orders with itemIds
        |
        v
NestJS API: load catalog prices, validate stock, calculate total
        |                     |
        | create order        | save CREATED order
        v                     v
Razorpay Orders API        MongoDB: payment_orders
        |
        v
Browser receives orderId, amount, currency, and public keyId
        |
        v
Razorpay Checkout collects payment details directly
        |
        | success callback: order ID, payment ID, signature
        v
POST /payments/verify
  API verifies signature, fetches payment from Razorpay,
  checks order/amount/currency, and updates MongoDB

Separately, after a payment event:
Razorpay -- signed HTTPS webhook --> POST /payments/webhooks/razorpay
                                      verify raw-body signature
                                      deduplicate event ID
                                      update MongoDB payment status
```

The browser verification request and the webhook are two separate ways the
backend learns about a payment. The API does not trust a browser success screen
by itself. It verifies the signature and fetches the payment details from
Razorpay. The webhook signature is checked independently.

## 2. Local Next.js storefront

The storefront in [`razorpay-checkout-web`](./razorpay-checkout-web) loads its
menu from `GET /payments/items`, lets the customer build a cart, and sends only
item IDs to `POST /payments/orders`. The API reads current prices and stock
from MongoDB before creating a Razorpay order.

The app opens Razorpay Checkout, sends the returned payment ID and signature to
`POST /payments/verify`, and displays the order status. It also saves the active
order ID in browser storage and restores the order status after a page refresh.
The browser never receives Razorpay secrets.

### Run the app locally

Run the API and storefront in separate terminals:

```powershell
Set-Location 'C:\Learning\Razor_pay\razorpay-payments-api'
pnpm run start:dev
```

```powershell
Set-Location 'C:\Learning\Razor_pay\razorpay-checkout-web'
pnpm dev
```

Open `http://localhost:3000`. The API's default allowed
frontend origin is `http://localhost:3000`. If `FRONTEND_URL` is set to a
different origin in `.env`, use that origin and restart the API.

Use Razorpay **Test Mode** payment methods. A successful Checkout payment calls
the API verification endpoint; a failed payment or a dismissed modal is
displayed in the storefront.

## 3. Backend files and their responsibilities

| File                                                                                                                               | Responsibility                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`src/main.ts`](./razorpay-payments-api/src/main.ts)                                                                               | Starts NestJS, enables CORS, applies request validation, and enables `rawBody` so the webhook signature can be checked against the exact request bytes. |
| [`src/app.module.ts`](./razorpay-payments-api/src/app.module.ts)                                                                   | Loads configuration and registers the database and payments modules.                                                                                    |
| [`src/config/env.validation.ts`](./razorpay-payments-api/src/config/env.validation.ts)                                             | Fails startup if required database or Razorpay variables are missing and validates `PORT`.                                                              |
| [`src/database/database.module.ts`](./razorpay-payments-api/src/database/database.module.ts)                                       | Connects Mongoose to the configured MongoDB URI.                                                                                                        |
| [`src/payments/catalog/catalog-item.schema.ts`](./razorpay-payments-api/src/payments/catalog/catalog-item.schema.ts)                 | Defines the `catalog_items` collection and its price, stock, and menu-order fields.                                                                      |
| [`src/payments/catalog/catalog.service.ts`](./razorpay-payments-api/src/payments/catalog/catalog.service.ts)                       | Seeds missing sample products and reads current catalog data from MongoDB for display and order pricing.                                                  |
| [`src/payments/payments.controller.ts`](./razorpay-payments-api/src/payments/payments.controller.ts)                               | Exposes the order, verification, and Razorpay webhook HTTP routes.                                                                                      |
| [`src/payments/dto/create-order.dto.ts`](./razorpay-payments-api/src/payments/dto/create-order.dto.ts)                             | Validates the create-order body: numeric INR amount, at least ₹1, no more than two decimal places; optional currency and metadata.                      |
| [`src/payments/dto/verify-payment.dto.ts`](./razorpay-payments-api/src/payments/dto/verify-payment.dto.ts)                         | Requires the three non-empty string fields returned by Checkout for payment verification.                                                               |
| [`src/payments/payments.module.ts`](./razorpay-payments-api/src/payments/payments.module.ts)                                       | Registers the Razorpay SDK client, Mongoose models, controller, and payment service.                                                                    |
| [`src/payments/payments.service.ts`](./razorpay-payments-api/src/payments/payments.service.ts)                                     | Creates and stores orders, verifies payments, and applies webhook events to stored orders.                                                              |
| [`src/payments/guards/razorpay-webhook.guard.ts`](./razorpay-payments-api/src/payments/guards/razorpay-webhook.guard.ts)           | Verifies Razorpay's webhook HMAC using the webhook secret and raw request body, with a timing-safe comparison.                                          |
| [`src/payments/schemas/payment-order.schema.ts`](./razorpay-payments-api/src/payments/schemas/payment-order.schema.ts)             | Defines the `payment_orders` collection and payment status values.                                                                                      |
| [`src/payments/schemas/webhook-event.schema.ts`](./razorpay-payments-api/src/payments/schemas/webhook-event.schema.ts)             | Defines the `webhook_events` collection used to track and deduplicate incoming events.                                                                  |
| [`src/payments/payments.service.spec.ts`](./razorpay-payments-api/src/payments/payments.service.spec.ts)                           | Unit tests for order creation, verification, and webhook processing using mocked Razorpay/MongoDB clients.                                              |
| [`src/payments/guards/razorpay-webhook.guard.spec.ts`](./razorpay-payments-api/src/payments/guards/razorpay-webhook.guard.spec.ts) | Unit tests for webhook signature validation.                                                                                                            |
| [`test/app.e2e-spec.ts`](./razorpay-payments-api/test/app.e2e-spec.ts)                                                             | Currently tests the starter app's `GET /` route only; it does not exercise the payment API end to end.                                                  |
| [`.env.example`](./razorpay-payments-api/.env.example)                                                                             | Template for local environment variables. Copy it to `.env` and fill in local/test values.                                                              |

### Key service behavior

**Create order**

1. Validates the amount and supported currency (`INR`).
2. Converts rupees to paise (`₹10.25` becomes `1025`).
3. Creates an order with Razorpay using the server-side API key secret.
4. Saves the corresponding order in MongoDB with status `CREATED`.
5. Returns the order ID, amount in paise, currency, receipt, status, and public
   key ID to the browser.
6. Stores optional metadata with the order, subject to 15 key-value pairs and
   a 256-character limit for each key and value.

**Verify payment**

1. Computes the expected HMAC from
   `razorpay_order_id|razorpay_payment_id` using `RAZORPAY_KEY_SECRET`.
2. Rejects an invalid signature.
3. Finds the matching order saved in MongoDB.
4. Fetches the payment from Razorpay and compares payment ID, order ID, amount,
   and currency with the stored order.
5. Updates the payment status based on the verified Razorpay payment.
   Refunded payments are rejected, and already-paid orders only accept the
   payment ID that completed the order.

**Process webhook**

1. The guard checks `x-razorpay-signature` against an HMAC of the exact raw body
   using `RAZORPAY_WEBHOOK_SECRET`.
2. The controller reads the `x-razorpay-event-id` header.
3. The service stores the event and avoids reprocessing an event already marked
   `PROCESSED`.
4. Supported payment events update a matching order only when the order ID,
   amount, and currency match.

## 4. HTTP API reference

### Create an order

`POST /payments/orders`

Example request:

```json
{
  "amountInr": 10.25,
  "currency": "INR",
  "metadata": {
    "cartId": "cart-123"
  }
}
```

Example response (the receipt and IDs will differ):

```json
{
  "orderId": "order_example",
  "amount": 1025,
  "currency": "INR",
  "receipt": "rcpt_example",
  "status": "CREATED",
  "keyId": "rzp_test_example"
}
```

`amount` in the response is **paise**, not rupees. The API only accepts INR.
Extra request properties are rejected by the global validation pipe. Metadata
is optional and is limited to 15 key-value pairs; each key and value can contain
at most 256 characters.

### Verify Checkout payment

`POST /payments/verify`

```json
{
  "razorpay_order_id": "order_example",
  "razorpay_payment_id": "pay_example",
  "razorpay_signature": "signature-returned-by-checkout"
}
```

The response contains the order ID, payment ID, and verified backend status.
Do not treat data displayed in the browser as proof of payment; use the API's
verified result and backend state.

### Receive Razorpay webhook

`POST /payments/webhooks/razorpay`

This endpoint is intended to be called by Razorpay, not by the checkout page.
It requires the Razorpay signature and event ID headers. The backend returns an
acknowledgement after accepting/processing an event.

## 5. Payment status meanings

| Status       | Meaning                                                         |
| ------------ | --------------------------------------------------------------- |
| `CREATED`    | Razorpay order exists; payment has not yet been confirmed.      |
| `AUTHORIZED` | Payment was authorized, but Razorpay has not reported capture.  |
| `PAID`       | Payment was captured or Razorpay reported the paid order event. |
| `FAILED`     | Payment failed. The order may contain a failure reason.         |

An order does not become `PAID` simply because it was created or the webhook was
configured. A test payment must be completed and captured. If the account uses
manual capture, configure capture according to the intended payment policy and
wait for Razorpay's captured event/status before fulfilling an order.

## 6. Environment variables and secrets

The API requires these server-side values:

| Variable                  | Purpose                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `PORT`                    | API listening port; defaults to `4000`.                                                    |
| `FRONTEND_URL`            | Exact browser origin allowed by CORS; local default is `http://localhost:3000`.            |
| `MONGODB_URI`             | MongoDB connection string.                                                                 |
| `RAZORPAY_KEY_ID`         | Razorpay public key ID; returned to Checkout. Use a test key in Test Mode.                 |
| `RAZORPAY_KEY_SECRET`     | Private API key secret used by the server to create orders and verify Checkout signatures. |
| `RAZORPAY_WEBHOOK_SECRET` | Separate secret configured for the Razorpay webhook signature.                             |

Never commit `.env`, paste secret values into chat, or put either secret in
browser JavaScript. If a key or webhook secret has been exposed, rotate it in
the dashboard.

## 7. Configure and test webhooks locally

Razorpay cannot call `localhost` on your computer. For local webhook testing:

1. Start the API on port `4000`.
2. Run an HTTPS tunnel to port `4000` (for example, `ngrok http 4000`).
3. In the Razorpay Dashboard's **Test Mode** webhook settings, set the URL to
   `https://<your-tunnel-host>/payments/webhooks/razorpay`.
4. Set the dashboard webhook secret to exactly the same value as
   `RAZORPAY_WEBHOOK_SECRET` in the running API environment. This is separate
   from `RAZORPAY_KEY_SECRET`.
5. Subscribe to `payment.authorized`, `payment.captured`, `payment.failed`, and
   `order.paid`.
6. Complete a Test Mode payment and inspect the webhook delivery result in the
   dashboard. The tunnel must remain running. If its URL changes, update the
   webhook URL.

The webhook is delivered independently from the browser's `/payments/verify`
request. Check both the verification response and Razorpay's webhook delivery
log when validating the complete flow.

## 8. Security and production notes

- Razorpay Checkout handles payment entry. This application should not collect
  or store card numbers, CVV, PINs, OTPs, or UPI credentials.
- Use HTTPS for the production frontend, API, and webhook endpoint.
- The amount field in this HTML page is deliberately user-controlled for
  sandbox testing. A production backend must calculate the price from trusted
  server-side product/cart data; never accept the payable price as authoritative
  just because it came from the browser.
- Add the production application's authentication and authorization where
  needed, plus rate limiting, operational monitoring, database access controls,
  backups, and appropriate retention for stored webhook payloads.
- Restrict CORS to the production frontend origin.
- Replace `localhost` URLs and Test Mode credentials when deploying. Keep test
  and live credentials/webhook configuration separate.
- The local checkout page prints response data for debugging. Do not copy this
  logging pattern into production if it would expose payment identifiers or
  signatures in browser logs.
- This integration uses Razorpay Checkout; it is not custom application-level
  end-to-end encryption. Use Razorpay's supported Checkout integration and
  transport security rather than implementing your own card encryption.

## 9. Tests and validation commands

From `razorpay-payments-api`:

```powershell
npm test
npm run test:e2e
npm run build
```

The unit tests mock Razorpay and MongoDB; they do not create real payments. The
current E2E test only checks `GET /`. A full integration test still requires a
real Test Mode checkout and a reachable webhook endpoint.
