# Paddle sandbox

**Keep `BILLING_MODE=disabled` for the $0 trial.** All five plans can be evaluated in Owner dashboard → Plans with no billing credentials. Real checkout is blocked in this release. Setting a live environment does not activate it.

## Optional sandbox rehearsal

1. Use an isolated test profile. Prepare four distinct monthly sandbox prices matching [the plan table](SUBSCRIPTIONS.md). Use test credentials only.
2. In the private server configuration set `BILLING_MODE=sandbox`, `PADDLE_ENV=sandbox` and `PADDLE_ENVIRONMENT=sandbox`. Fill `PADDLE_API_KEY`, `PADDLE_CLIENT_TOKEN` (test_ prefix) and `PADDLE_WEBHOOK_SECRET` with sandbox values.
3. Map the four sandbox price IDs to `PADDLE_PRICE_PREMIUM`, `PADDLE_PRICE_BUSINESS`, `PADDLE_PRICE_ULTRA` and `PADDLE_PRICE_ASTRA_ENTERPRISE`. Restart the test server. Never put API keys or webhook secrets into React.
4. A full external test requires an approved test checkout domain and a reachable HTTPS endpoint for `POST /webhooks/paddle`. Deliver transaction.completed and subscription lifecycle events with their original signature and raw body. A remote provider cannot directly call the local loopback address. No public endpoint or tunnel is provided. Keep the private owner interface off the internet.
5. In a test account check checkout, signed completion, duplicate delivery, expiring access, scheduled cancellation, portal and recovery. A browser success page alone cannot grant a plan. The server checks the bound transaction, price, quantity, subscription identity and period, and records processed events.
6. Disable the sandbox and remove test credentials afterwards. Review test records separately from real subscriptions.

Use `npm test` for offline coverage with simulated responses and signed fixtures. No real sandbox credentials were provided. Real merchant approval, tax handling, refunds, chargebacks, reconciliation and end-to-end delivery verification remain launch work. Do not accept payments or purchase infrastructure during this trial.
