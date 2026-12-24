# Paid quiz backend

Node 24+, Express, Stripe Checkout, SQLite. One card payment of USD 9.99 unlocks one server-generated result. This repo does not include the quiz scorer or frontend.

## Setup

1. Run `npm ci` and `npm test`. Copy .env.example to .env for local development. Use managed secrets in production.
2. Set STRIPE_SECRET_KEY to a Stripe sandbox secret key. Generate QUIZ_SERVICE_KEY with `node -p "require('node:crypto').randomBytes(32).toString('base64url')"` and share only with the trusted scoring server. Set APP_ORIGIN to the HTTPS frontend origin without a trailing slash.
3. Run `stripe listen --events checkout.session.completed --forward-to localhost:3000/webhook` and set STRIPE_WEBHOOK_SECRET to the listener's signing secret. Run `npm start`.
4. For deployment register the public HTTPS /webhook endpoint for checkout.session.completed and use its own signing secret. Match the Stripe account and mode. Confirm the full flow in sandbox before switching to live keys. See [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment) and [signature verification](https://docs.stripe.com/webhooks/signature).
5. Use one server process with a persistent private DB_PATH outside the public web root. Protect the database and backups as sensitive plaintext. Use TLS and disable request body and Authorization logging. Restrict /orders to your scoring service at the network edge. Rate limits are per process and socket IP. Behind a proxy enforce client limits at the edge and configure Express trust proxy for your specific trusted hops before serving traffic.

## Integration

Use a same-origin server adapter for the browser. Keep the order token in a server-side session identified by a Secure, HttpOnly, SameSite=Lax cookie. Protect state-changing browser routes against CSRF. Never put tokens in URLs. The adapter and scoring service are external dependencies.

1. Score answers on the trusted server. Call `POST /orders` with `Authorization: Bearer <QUIZ_SERVICE_KEY>`, Content-Type application/json and e.g. `{"result":{"score":93}}`. Store the returned token with that quiz attempt. Only its SHA-256 digest is persisted here. Reuse that order on retries. Never accept a browser-supplied score or expose the result in frontend assets.
2. Call `POST /create-checkout-session` with `Authorization: Bearer <token>` and redirect the browser to the returned url. Repeat requests reuse the open session. Checkout creation is available for 24 hours from order creation. A 409 means check results or start a new attempt if expired.
3. On /quiz?checkout=returned call `GET /results` with the same order bearer token. A 202 means pending. Retry every few seconds with a bounded timeout and offer a manual recheck. A 200 returns the result. A 401 means invalid or expired access. Render result fields as text. Cancellation returns to /quiz?checkout=cancelled.
4. Only a signed paid event matching mode, order, session, currency and total unlocks access. Duplicate deliveries are harmless. A redirect alone grants nothing. Monitor webhook delivery failures in Stripe.

Access expires seven days after order creation. Expired records are purged on startup and hourly. Anyone possessing the order token can read its paid result until expiry. There is no account recovery or automatic refund/dispute revocation. Keep card-only payments unless you add delayed payment event handling.
