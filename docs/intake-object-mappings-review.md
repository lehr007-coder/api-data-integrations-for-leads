# Proposed intake-owned object mappings — review only

Prepared December 7, 2026. No schema creation, CRM write, deployment, credential installation or runtime activation is authorized by this document. All new object and field IDs are **unassigned** until separately approved creation and independent readback. Proposed keys below are names, not existing HighLevel IDs.

## Existing destinations retained

- Location: `SeZr4YCwEZ50IcWqylkQ`.
- People: standard Contact identity/address/source; verified nonempty `lead_priority_label` only. No Ylopo-owned field substitution.
- Deals: existing seller pipeline `118WTx6yjDJJzNotlWdX`; no stage selected and no opportunity writer implemented.
- Raw data and summary evidence: existing private R2; keep this path working. Never store credentials, full court records or raw provider payloads in a CRM object.
- Existing TOS Properties, Transactions and Change Log Entries remain owned by Transaction OS and unchanged.

## Minimal proposed schemas

Field types are logical review types; exact HighLevel API enum, uniqueness support and association capabilities must be validated before implementation. Omit absent values rather than clearing existing data. Estimates keep provider, observation time and estimated status; no inferred property facts.

### Public Record Event — proposed key `intake_public_record_event`

| Proposed field | Type | Source / rule |
|---|---|---|
| event_ref (primary) | single-line text | deterministic provider + provider-record/event identity; exact algorithm reviewed before creation |
| event_type | single-line text | normalized `leadType`; preserve source classification |
| event_date | date | `filingDate`, only if supplied and valid |
| case_number | single-line text | `caseNumber`, minimum lawful source identifier |
| source_provider | single-line text | `sourceProvider`, required provenance |
| county | single-line text | `county`, no guessed jurisdiction |
| property_address | single-line text | `propertyAddress`, supplied source only |
| compliance_status | single-line text | `complianceStatus`; not marketing consent |
| cloudflare_record_ref | single-line text | `cloudflareRecordRef`, required R2 reference, no signed URL |

Use only for licensed/lawful event metadata; keep sensitive divorce/probate details and raw source material out. Initial association proposal: many events to one confidently matched Contact; optional confirmed Opportunity association. No address-only auto-match and no automatic contact creation from an object event.

### Property Intelligence — proposed key `intake_property_intelligence`

| Proposed field | Type | Source / rule |
|---|---|---|
| property_ref (primary) | single-line text | provider + stable parcel/property ID; address alone is not a dedupe key |
| source_provider | single-line text | `sourceProvider`, required |
| source_property_id | single-line text | input `attom_id` or verified provider equivalent; retain provider identity |
| property_address | single-line text | `propertyAddress` |
| estimated_value | number | `estimatedValue`, optional estimate, no fabricated zero |
| estimated_equity | number | `estimatedEquity`, optional estimate |
| observed_at | date-time | source observation timestamp; ingestion timestamp must be separately labelled if source absent |
| cloudflare_record_ref | single-line text | R2 evidence reference |

One provider-specific record per verified property identity; multiple observations stay in R2 until append/update semantics are approved. Do not overwrite TOS property records or treat owner-name similarity as identity proof. Contact/Opportunity association requires independent ownership/entity match.

### Compliance Review — proposed key `intake_compliance_review`

| Proposed field | Type | Source / rule |
|---|---|---|
| review_ref (primary) | single-line text | event/source reference + review identifier |
| cloudflare_record_ref | single-line text | required intake evidence reference |
| compliance_status | single-line text | normalized decision; unknown remains unknown |
| dnc_status | single-line text | only documented screening outcome with evidence |
| evidence_ref | single-line text | private archive reference, not raw personal data or a bearer link |
| reviewed_at | date-time | actual completed review time, absent until performed |

Do not add default true permission flags. DNC clear does not establish TCPA consent, email permission or outreach approval. Keep review-provider/version and decision rationale in private evidence. Many reviews may relate to one verified Contact and/or Public Record Event; no workflow action on creation until separately audited.

### API Source Sync — optional, defer creation

Retain provider sync receipts in existing R2 first. If a genuine CRM reporting requirement justifies a new object later, propose only sync_ref, provider_name, started_at, completed_at, status, nonnegative record counts and cloudflare_batch_ref. No raw errors containing credentials or customer payloads. No new object is needed merely to store existing archive evidence.

## Review gates before any implementation

1. Confirm account permission/capacity: Add custom object is currently disabled; cause unknown. Do not upgrade plans or repurpose another object's slots.
2. Approve the three required schemas, associations, retention/access rules and lawful source; leave optional API Source Sync deferred.
3. Verify provider entitlement, source identity, idempotency and permissioned association semantics offline with synthetic fixtures before a CRM writer is built.
4. Inspect object-created/updated triggers, apps and notification effects. Create schemas and run live acceptance only under separate explicit approval.

This proposal clears missing design work for review; it does not claim installed mappings or full CRM acceptance.


## Capacity gate resolved: current location is full — December 7, 2026

A fresh native Settings → Objects read confirms ten existing custom objects and a disabled Add custom object control. HighLevel's [current official limit](https://help.gohighlevel.com/support/solutions/articles/155000006631-custom-objects-in-all-plans-higher-limit) is ten per location across all plans, with no upgrade above that cap. The three proposed schemas cannot currently be created in this location while preserving its existing objects. No deletion, repurposing, migration or paid upgrade is proposed or authorized. This resolves the capacity diagnosis, not schema installation.

For the permitted read-only property lane, retain source-labelled results in the helper output and existing private evidence design; no CRM object is required to inspect county records. Existing R2 raw/summary storage remains implemented, but the new helper does not upload anything. Full CRM event/object acceptance stays blocked until an owner-approved architecture/capacity decision is made. R2 is not relabelled as searchable CRM object acceptance. Do not trigger any existing object's workflows to work around the cap.


## Current resolution

The evidence-only lane now uses the [existing private R2 design](intake-capacity-screening-design.md), with append-by-new-key screening receipts and current authenticated record reads. These three native schema proposals are future review material, not blocking requirements for evidence capture. No existing object is deleted, renamed or repurposed, and no new CRM schema is created. Full native-object reporting remains unimplemented rather than being relabelled complete.
