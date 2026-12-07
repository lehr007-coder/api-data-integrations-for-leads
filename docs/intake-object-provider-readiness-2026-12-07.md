# Intake object and provider readiness — December 7, 2026

Scope: read-only verification of production location `SeZr4YCwEZ50IcWqylkQ`, with no CRM submissions, configuration changes, provider lookups, scheduled runs or messages. Evidence is dated, not a current entitlement guarantee.

## Custom-object decision

Native HighLevel Settings → Objects showed ten custom objects: Featured Listings, Ylopo Event, Onboardings, Condo Transactions, Change Log Entries, Properties, Transactions, Parties, Deadlines and Document Packets. No exact Public Record Event, Property Intelligence, Compliance Review or API Source Sync object appeared. The Add custom object control was disabled; the reason was not established and is not inferred to be a plan limit.

| Required logical object | Verified existing mapping | Disposition |
|---|---|---|
| Public Record Event | None | NEEDS_DATA: no compatible event schema verified |
| Property Intelligence | None | Do not substitute Transaction OS Properties |
| Compliance Review | None | Do not substitute transaction audit/history objects |
| API Source Sync (optional) | None | Keep optional; existing R2 can retain intake evidence, but is not a CRM object |

The inspected Properties object has ID `6a179b6c9129eed89dda36b7`, internal key `custom_objects.tos_property`, and primary field `custom_objects.tos_property.tos_property_address`. Its description is physical property/static attributes; its one saved association is many-to-many with Transactions. These observations establish Transaction OS ownership, not compatibility with intake enrichment fields. No field or association was created, renamed, saved or repurposed. No schema ID was guessed.

Source at merged main `75f1d5bada538ff032ab6d1cf67a829e9b8df75e` implements no custom-object or opportunity writer. These missing mappings therefore block the planned full event/object system, not the already deployed contact safety repair. The existing R2 summary archive remains the implemented private evidence destination. Do not describe R2 as equivalent to searchable CRM objects or turn on new CRM behavior to clear the checklist.

## Provider eligibility

Direct GETs to this Worker's four local status routes completed at 22:15:49 UTC. Source inspection confirms these routes only inspect environment presence; they do not call providers, consume provider credits, write storage or CRM, or validate credentials.

| Source | Live/source evidence | Eligibility outcome |
|---|---|---|
| ATTOM | `configured=true`; standard property API URL | NEEDS_DATA: account-specific endpoint license, active allowance, per-call cost and overage protection not verified |
| Data.gov | `configured=true`; gateway adapter restricts hosts | NEEDS_DATA: no specific county/property dataset or source-to-lead mapping selected; key validity and agency permission untested |
| REOL | `configured=true`; only status route exists | NOT IMPLEMENTED: vendor identity, endpoint/auth documentation, entitlement and parser contract needed before live fetching |
| Smarty | `configured=false`, `hasAuthId=true`, `hasAuthToken=false` | BLOCKED: matching credential pair incomplete; subscription/remaining allowance and charge protection unverified |
| DNC / skip trace | Completion callback routes accept supplied results | NEEDS_DATA: callbacks are not actual provider integrations, verified screening, consent or lawful outreach permission |
| Direct mail | No provider implementation verified | Optional; no account, spend or dispatch authorized |
| Manual authorized source | Existing normalized intake contract can receive supplied payloads | Recommended first acceptance lane: synthetic offline data, then a separately approved legitimate source and intake; not a verified CSV parser or permission to POST |

Public official references checked December 7:

- [ATTOM API pricing](https://www.attomdata.com/solutions/delivery/property-data-api/pricing/): endpoint coverage varies by license. A stored API key is not proof of a current free allowance.
- [ATTOM documentation](https://api.developer.attomdata.com/docs): developer trial availability does not prove this account's trial status or production use rights. No trial started.
- [Smarty authentication](https://www.smarty.com/docs/account/authentication) and [license selection](https://www.smarty.com/docs/account/license-selection): verify a matched server key pair and the account's relevant subscription.
- [Smarty exhausted lookups](https://www.smarty.com/docs/account/what-happens-when-i-use-up-all-my-lookups): renewal can occur with a payment method, so no lookup is justified without charge protection verification.
- [api.data.gov developer manual](https://api.data.gov/docs/rate-limits/): participating agency coverage and service-specific limits must be checked. Gateway access is not a county public-record feed or a verified application-specific data license.

## Remaining gates

1. Recover or approve compatible intake-owned schemas and association requirements before any new object implementation; do not reuse TOS/Ylopo objects by name similarity.
2. Verify existing provider account entitlement and zero-charge bounds before any paid-capable data call. Missing Smarty secret is recorded, not installed or rotated.
3. Select one legitimate manual source or licensed dataset with a source mapping; no bulk ingestion or outreach is enabled here.
4. Actual authenticated CRM acceptance, workflow/assignment downstream effects and any future write remain separately gated.

Resolved: current object inventory, incorrect TOS reuse assumption, Smarty incomplete-pair diagnosis, REOL implementation gap, and the distinction between installed keys and provider eligibility. Unresolved entitlements and schemas remain NEEDS_DATA rather than passing from presence alone.
