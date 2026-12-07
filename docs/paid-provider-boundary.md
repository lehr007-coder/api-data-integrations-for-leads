# Free intake scope and held optional providers

The free intake scope is an explicitly invoked, read-only Miami-Dade County
parcel lookup by exact folio through `scripts/miami-dade-parcel.mjs`. This is a
real property-record source, not address validation or geocoding. It does not
supply statewide coverage, skip tracing, DNC screening, foreclosure monitoring,
or ATTOM-equivalent enrichment. A lookup is not permission to import into CRM.

ATTOM and Smarty are optional enhancements and are not acceptance dependencies
for that limited county lookup. Neither credential presence nor an enabled CRM
import policy demonstrates provider entitlement, free credits, or spending
protection. Existing account checks did not establish usable entitlement.

## Enforced execution boundary

- Authenticated ATTOM property, batch and foreclosure routes return HTTP 423 with
  `held: true` and `PROVIDER_ENTITLEMENT_UNVERIFIED` before reading a payload,
  contacting a provider, or writing storage/CRM.
- The scheduled ATTOM handler returns the same explicit hold with `skipped: true`.
  The existing schedule remains installed; no search or archive write is attempted.
- Authenticated Smarty address lookup returns the same explicit HTTP 423 hold.
- Unauthenticated requests still return 401. Status routes remain available and
  distinguish `configured` credential presence from `executionHeld: true`.
- Existing provider implementations are retained privately for review, but public
  routes and the scheduled handler cannot reach them. There is no environment
  override or self-approval flag that enables them.

Re-enabling either provider requires an independently verified matching account
and credential, usable entitlement, per-call cost and enforced protection from
charges/overage/renewal, plus a separately reviewed and approved code release.
CRM-write and downstream screening gates remain independent requirements.

## Verification

Offline tests compile the actual Worker and exercise all four provider routes
and its scheduled handler with configured synthetic credentials and searches.
Both missing and CRM-enabled import policies produce zero mocked network calls
and zero storage writes. Authentication and status behavior are checked too.
No live provider lookup, CRM operation, schedule run or credential change is used.

The quarantine must be released before it changes the deployed runtime. Passing
these tests does not claim the production Worker has already been quarantined.
