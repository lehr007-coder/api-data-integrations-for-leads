# Tracerfy intake connection — prepared, real acceptance held

Verified December 8, 2026 against the provider's current [OpenAPI](https://www.tracerfy.com/skip-tracing-api-documentation/openapi.json), [instant trace](https://www.tracerfy.com/skip-tracing-api-documentation/tag/skip-tracing/POST/v1/api/trace/lookup/) and [DNC v2](https://www.tracerfy.com/skip-tracing-api-documentation/tag/phone-verification-dnc/POST/v2/api/dnc/lookup/) contracts.

## Actual account and safe connection

The owner approved the free email-only Google sign-in/account. The signed-in profile's existing API key was read privately, encrypted for an in-memory handoff and used only for the free analytics GET. It was not rotated, stored in source or installed in a Worker. API account 15002 returned HTTP200 with matching response-header/body request ID. Balance is zero; no debt, no payment method and auto-top-up off. The sanitized receipt is in provider-acceptance/tracerfy-account-preflight.json. This verifies actual authentication, not paid lookup eligibility.

The production profile has no webhook destination. API-job email notifications are currently ON; they were not changed. Do not submit an asynchronous job under the no-messages boundary. Disable only this account's job emails with owner approval before any real acceptance that might notify; verify again afterward. No CRM integration, API connector link or schedule was created.

## Reproducible connection checks

- `node scripts/tracerfy-readiness.mjs --sandbox`: two synchronous calls only to the official https://mock.tracerfy.com host with public sandbox marker and fixed synthetic documentation inputs. The DNC phone is taken from the preceding trace response. Validates request-ID/header correlation, timestamps, input property, one matched person, same phone and DNC flags. Returns a sanitized synthetic receipt and admin_hold; never CRM approval or real provider acceptance.
- `node scripts/tracerfy-readiness.mjs --preflight`: requires TRACERFY_API_KEY supplied through an approved ephemeral environment; GET only to the fixed free analytics endpoint. Rejects debt, automatic top-up or saved-payment exposure and reports NEEDS_CREDITS below ten credits. It never performs a live lookup.

The hosted sandbox pair passed with two real provider-hosted request IDs in provider-acceptance/tracerfy-hosted-sandbox.json. Fake sandbox contact values are not exported. Offline tests cover failures and identity/correlation rejection. No live paid POST exists in this utility, no external callback is invoked, and no R2 or CRM state is written.

## Exact remaining real-acceptance gate

1. The live credit-purchase page has a minimum of **1,000 prepaid credits / $20**, including Custom. Credits are explicitly non-refundable. No purchase, card entry, subscription or top-up was authorized or performed. Public bulk pricing is not the instant API price.
2. One synchronous `/v1/api/trace/lookup/` hit costs **5 credits / $0.10**; a separate `/v2/api/dnc/lookup/` on one selected returned phone costs **5 credits / $0.10**. The planned pair therefore consumes at most ten credits / $0.20, but funding the empty account requires the separately approved $20 minimum, not a $0.20 checkout. A miss stops the pair and does not establish acceptance. Multiple people stop for review; no bulk submissions or paid retries.
3. Approve the specific real contact/property, legitimate purpose and provider destination before transmitting personal data. Establish an intake record reference in the private evidence store; preserve an independent identity match. No customer data belongs in Git. Keep original response evidence private and correlate provider-generated request IDs/timestamps and the same returned phone. A provider match or clean DNC flag is not consent or permission to contact.
4. Approve secure retention/use of the existing key for that exact acceptance lane. Preserve production keys/bindings. After the funding/identity/notification gates are met, review a separately armed executor; this preparation utility cannot execute paid requests.
5. Retain both provider results and independent readback privately; keep route=admin_hold, provider acceptance separate from consent, and CRM writes off. The existing callbacks still label submitted evidence unverified; do not bypass their hold or mark them verified merely because a request succeeds.

## Deployment isolation

Only a manual script, offline tests and documentation/receipts change. Worker runtime, Wrangler config, secrets, bindings and production integration settings are untouched. Branch pushes run offline CI. This repository deploys on *every main push*, including documentation changes; do not merge without exact-release approval. Source backup is not deployment authorization.
