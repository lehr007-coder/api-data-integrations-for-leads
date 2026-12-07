# PR #3 release review — December 7, 2026

## Reviewed change

Two explicit read-only command-line helpers, tests and evidence/design documents. Primary property source is Miami-Dade County GIS exact-folio query; Census is optional geocoding, not a property-provider substitute. No helper is imported by the deployed Worker.

## Scope and preservation

Compared against merged main `75f1d5bada538ff032ab6d1cf67a829e9b8df75e`: src/, wrangler.toml, package.json, package-lock.json and deployment workflow are byte-unchanged. No dependency, credential, variable, resource binding, schedule, policy, route, provider default or integration destination changes. Existing explicit-enabled background policies retain their behavior; this PR does not disable or certify them.

## Checks

- Full offline suite: 21 tests; TypeScript check and diff check pass.
- Wrangler 4.95.0 dry-run builds successfully. The existing namespace placeholder is intentionally replaced by CI and verified against the live account/KV target before deployment; it is not a new namespace.
- Live public county-property read and published parcel cross-check passed with no auth/card/credit/storage/CRM use. No repeat live read needed merely to review the unchanged helper.
- Source review: strict folio validation prevents arbitrary SQL; fixed HTTPS host/fields, GET only, no credentials, no redirects/retries/bulk sweep, bounded deadline/response, service/schema/identity and duplicate checks. No customer/owner data in tests. Helpers do not call intake or CRM.
- The source-shaped parcel payload stays held in an offline test spanning normalization, scoring, compliance, distribution and import policy, including explicit sync with required-contact gating. This is not live business acceptance or a test of every stored policy configuration.
- Credential values were not added to source or fixtures. Account/key identifiers in documentation are labelled evidence metadata; no raw secret values included.

## What merging triggers

`.github/workflows/deploy.yml` runs on main push: locked dependency install, full offline suite, typecheck, namespace substitution, live account/KV preflight, then production `wrangler deploy`. Even though Worker runtime inputs are unchanged, merging still redeploys production. Do not merge under read-only preparation authorization alone; obtain owner approval for the exact final PR head and automatic release.

## Production verification after approval

Record current deployment and complete binding metadata fingerprint/secret-name set before merge. After automatic release passes, independently verify active version at 100% matches deploy output, health GET 200, unauthenticated protected record GET 401, and preserved bindings/secret names/hourly schedule. Do not call any intake, provider mutation, callback, manual cron, CRM or message path. Stop on release/preflight drift; no credential repair or blind retry.

## Remaining acceptance limits

The CLI is usable from the reviewed checkout without deployment. It does not activate ingestion or create GHL schemas. The current location is at its ten-object hard cap; the proposed three new objects cannot be installed without a separately approved architecture/capacity decision. Smarty remains expired with documented original numeric/UUID mismatch; ATTOM observed application remains suspended. DNC/skip trace callbacks are not verified screening integrations. No CRM write or assignment safety is established by this release.
