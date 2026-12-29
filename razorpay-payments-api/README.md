<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

This project is already instrumented. To connect it, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It writes the app key and secret into `.env` and makes every `nest start` script (`start`, `start:dev`, `start:debug`) load it. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand: create an application and an API key at [observe.nestjs.com](https://observe.nestjs.com), and set the pair as `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment the app runs in.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

## Razorpay payments API

### Configure and run

1. Start MongoDB locally on port `27017` and create a Razorpay Test Mode API key.
2. Copy `.env.example` to `.env` and set `PORT`, `FRONTEND_URL`,
   `MONGODB_URI`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and
   `RAZORPAY_WEBHOOK_SECRET`. The webhook secret is configured separately in
   the Razorpay Dashboard.
3. Open Command Prompt in this project folder.
4. Install dependencies if needed with `pnpm install`.
5. Run `pnpm run start:dev` for development mode with file watching.

Example Windows commands:

```cmd
cd C:\Learning\Razor_pay\razorpay-payments-api
pnpm install
pnpm run start:dev
```

The API listens on port `4000` by default. If port `4000` is already in use,
stop the process using that port or change `PORT` in `.env`, then restart the
API.

Useful commands:

```cmd
pnpm run start       # Start once
pnpm run start:dev   # Start with watch mode
pnpm run build       # Compile the API
pnpm run start:prod  # Run the compiled API from dist/
pnpm test            # Run unit tests
```

The server validates its required environment variables at startup. Never send
the Razorpay key secret or webhook secret to a frontend or commit them to source
control.

### Catalog management

The API stores products in the `catalog_items` collection in the database
selected by `MONGODB_URI` (the local default database is `razorpay_payments`).
On startup, it inserts the original sample products only when their IDs are not
already present. Existing product documents are not overwritten, so database
price and stock edits survive API restarts and deployments.

Manage products directly in MongoDB Compass or another trusted database tool:

- `id` must be unique.
- `pricePaise` is an integer in paise (for example, ₹120 is `12000`).
- `inStock` controls whether the item can be ordered.
- `name`, `description`, `category`, and `currency` (`INR`) describe the item.
- `sortOrder` controls menu order; new products default to `0`.

The storefront reads the catalog from `GET /payments/items`, and order creation
re-reads selected products from MongoDB to calculate the price and check stock.
Do not expose database credentials or add unauthenticated catalog write routes.

### Complete payment flow

The checkout has two independent confirmation paths:

- **Browser verification** confirms that Checkout returned a valid payment
  signature and that the payment details match the stored order.
- **Razorpay webhooks** provide server-to-server payment-event updates that do
  not depend on the browser remaining open.

An order is not considered paid merely because it was created or a Checkout
modal opened successfully.

#### End-to-end sequence

```text
Browser
  |
  | 1. POST /payments/orders
  |    {"amountInr":499.99,"currency":"INR","metadata":{"cartId":"cart-123"}}
  v
NestJS API
  |
  | 2. Validate request and convert INR to paise
  | 3. Create an order with Razorpay
  | 4. Save the order as CREATED in MongoDB
  v
Razorpay Orders API
  |
  | 5. Return orderId, amount, currency, and public keyId
  v
Browser
  |
  | 6. Open Razorpay Checkout using the returned orderId
  v
Razorpay Checkout
  |
  | 7. User pays; Checkout returns order ID, payment ID, and signature
  v
Browser
  |
  | 8. POST /payments/verify with all three Checkout values
  v
NestJS API
  |
  | 9. Verify HMAC with RAZORPAY_KEY_SECRET
  | 10. Find the order in MongoDB
  | 11. Fetch payment details from Razorpay
  | 12. Compare payment ID, order ID, amount, and currency
  v
MongoDB
  |
  | 13. Update the verified order status
  v
Browser receives the verified result

Separately:
Razorpay --> signed webhook --> POST /payments/webhooks/razorpay
                                  |
                                  | Verify raw-body HMAC
                                  | Check event ID for duplicates
                                  | Update MongoDB order status
                                  v
                                200 OK response
```

#### 1. Create an order

Call `POST /payments/orders` from the frontend:

```json
{
  "amountInr": 499.99,
  "currency": "INR",
  "metadata": {
    "cartId": "cart-123"
  }
}
```

The API validates the input, converts `499.99` INR to `49999` paise, creates a
Razorpay order through the server SDK, and saves the order in MongoDB with status
`CREATED`.

Example response:

```json
{
  "orderId": "order_example",
  "amount": 49999,
  "currency": "INR",
  "receipt": "rcpt_example",
  "status": "CREATED",
  "keyId": "rzp_test_example"
}
```

The browser uses `keyId`, `orderId`, `amount`, and `currency` to open
Razorpay Checkout. The key ID is public, but `RAZORPAY_KEY_SECRET` must remain
on the API server.

#### 2. Complete payment in Checkout

Razorpay Checkout securely collects the payment method and contacts Razorpay.
After success, it returns:

- `razorpay_order_id`
- `razorpay_payment_id`
- `razorpay_signature`

Submit all three values to `POST /payments/verify`:

```json
{
  "razorpay_order_id": "order_example",
  "razorpay_payment_id": "pay_example",
  "razorpay_signature": "signature_returned_by_checkout"
}
```

The API then:

1. Builds `razorpay_order_id|razorpay_payment_id`.
2. Calculates an HMAC SHA-256 signature using `RAZORPAY_KEY_SECRET`.
3. Rejects the request if the calculated and returned signatures do not match.
4. Looks up the order in MongoDB.
5. Fetches the payment from Razorpay.
6. Confirms the payment ID, order ID, amount, and currency match the order.
7. Stores the verified payment status and payment ID.

Do not use a browser success screen as proof of payment. Fulfilment should use
the backend result and the MongoDB order state.

#### 3. Receive server-to-server webhook events

Razorpay cannot call `localhost` directly. Expose port `4000` with an HTTPS
tunnel for local testing:

```cmd
ngrok http 4000
```

Configure this URL in Razorpay Dashboard Test Mode:

```text
https://<your-tunnel-host>/payments/webhooks/razorpay
```

Set the dashboard webhook secret to the same value used by
`RAZORPAY_WEBHOOK_SECRET` in `.env`. Subscribe to at least:

- `payment.authorized`
- `payment.captured`
- `payment.failed`
- `order.paid`

The webhook guard verifies Razorpay's raw request-body HMAC using
`RAZORPAY_WEBHOOK_SECRET`. The service then:

1. Reads the `x-razorpay-event-id` header.
2. Stores the event ID in MongoDB.
3. Ignores a repeated processed event instead of applying it twice.
4. Updates a matching order only when its order ID, amount, and currency match.

The browser verification request and webhook delivery are separate. A webhook
may arrive before or after verification, so the application must handle both
paths safely.

#### Recover an order after a page refresh

The Next.js checkout app saves only the latest order ID in browser
`localStorage`. When the page is reopened, it requests
`GET /payments/orders/:orderId` and restores the order summary and payment
status. If the order is still awaiting confirmation, the app polls the status
endpoint while webhook events update the order in MongoDB. The saved ID is
removed after a terminal `PAID` or `FAILED` status is confirmed. No Razorpay
secrets or payment credentials are stored in the browser.

#### Payment status values

| Status       | Meaning                                                        |
| ------------ | -------------------------------------------------------------- |
| `CREATED`    | The Razorpay order exists, but payment is not confirmed.       |
| `AUTHORIZED` | Payment was authorized but Razorpay has not reported capture.  |
| `PAID`       | Payment was captured or Razorpay reported the order as paid.   |
| `FAILED`     | Razorpay reported payment failure.                              |

Configure automatic capture in Razorpay Dashboard if automatic capture is
required. With manual capture, the order can remain `AUTHORIZED` until capture
is performed and Razorpay reports it.

#### API endpoints

| Method | Endpoint                      | Purpose                                    |
| ------ | ----------------------------- | ------------------------------------------ |
| `GET`  | `/payments/items`             | Return catalog items for checkout testing. |
| `POST` | `/payments/orders`            | Create a Razorpay order and store it.      |
| `GET`  | `/payments/orders/:orderId`   | Read the status of a stored order.         |
| `POST` | `/payments/verify`            | Verify Checkout payment details.           |
| `POST` | `/payments/webhooks/razorpay` | Receive signed Razorpay server events.     |

#### Security and production notes

- Never commit `.env` or expose `RAZORPAY_KEY_SECRET` or
  `RAZORPAY_WEBHOOK_SECRET` to browser code.
- `amountInr` is demonstration input and is not a trusted production price.
  Production backends must calculate prices from server-side product or cart
  data.
- Restrict CORS to the intended frontend origin and protect payment operations
  with authentication and authorization in production.
- Replace Test Mode credentials and `localhost` URLs before deployment.
- Use an HTTPS webhook URL and keep Test Mode and Live Mode credentials separate.

Run `pnpm test`, `pnpm run test:e2e`, and `pnpm run build` to validate the
backend.
