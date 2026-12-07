# Intake capacity and screening safety design

December 7, 2026. Implemented in this candidate source, not yet deployed. No live intake, CRM, screening callback or object write was performed during verification.

## Capacity decision

Use the already bound private `RAW_PAYLOADS` R2 bucket `api-data-integrations-raw` as the canonical intake event/evidence archive. Keep GHL as the people/deal CRM. No new native GHL objects, buckets, databases, bindings, keys, queue consumers or subscriptions are required for this evidence-only lane. Do not delete or repurpose the ten existing objects to create slots.

HighLevel's [documented hard cap](https://help.gohighlevel.com/support/solutions/articles/155000006631-custom-objects-in-all-plans-higher-limit) is ten objects per location across all plans. Native inventory confirms ten and Add disabled. The earlier three-object proposal remains a future native-CRM design, not a prerequisite for this R2 evidence lane. This resolves the storage design; it does not claim the proposed GHL objects exist or that R2 is equivalent to CRM search/reporting.

| Logical responsibility | Existing storage / candidate behavior |
|---|---|
| Public Record Event | Existing original intake `${ref}.json` and source receipt; preserve provenance, no fabricated event |
| Property Intelligence | Existing source payload/ATTOM archive where applicable; county helper remains stdout-only until separately approved ingestion |
| Compliance Review | New per-callback `${ref}.screening/{dnc|skip-trace}-${uuid}.json` receipts within existing bucket; unverified status explicit |
| Latest readback / review hold | Existing `.dnc-complete.json`, `.skip-trace-complete.json`, `.admin-hold.json` compatibility snapshots |
| API Source Sync | Existing source/raw receipts; optional new native object not needed |

Every callback receipt gets a new random key, preserving replay and concurrent receipts before updating its latest snapshot. This is application-level append-by-new-key, not WORM storage: no bucket-lock rule was added, and privileged clients can still change/delete objects. No retention/access-control setting was modified. Existing authenticated `/records/status` and `/records/list` expose receipt references and correct stage labels; new screening holds take precedence over historical ready-action snapshots. No public download or new route is created.

## Screening defect and fix

Previously a missing DNC status defaulted to clear. A clear callback could overwrite manual-review status, remove routing holds, upsert CRM data and create a note/task. Skip-trace append could also upsert under a stored enabled policy. Neither callback independently verified provider evidence, contact identity or downstream effects.

Now:

1. DNC requires an explicit allowed status, nonempty provider and result_id before storage work. References are evidence assertions, not authenticated provider verification. IDs are bounded safe record references.
2. All DNC results and skip-trace appends are evidence-only: route=admin_hold, allowGhlSync=false. GHL credentials are not required because there is no downstream GHL call. Incoming ready/approved tags are removed and manual review is retained. DNC blocked stays blocked; clear/mail-only stays needs_review. A negative screening result is not TCPA/contact consent.
3. No callback creates contacts, notes or tasks, even when stored import policy enables CRM. It does not invoke provider lookups, queues or messaging. The generic `/admin/release` refuses screening holds with HTTP 409, so it cannot bypass the evidence gate. Other non-screening release behavior is unchanged.
4. Skip-trace evidence works with original intake `.json` as well as existing ATTOM records. Appended contact identity remains explicitly unverified; no skip-trace vendor is implied by accepting supplied data.

Compatibility: callbacks retain 200 for accepted evidence and existing latest-snapshot suffixes, `ghl.ok=false`, but return `admin_hold` instead of previously ready/blocked/mail-only automatic action routes. DNC supplied result remains available as `screening_result`. Missing DNC outcome/evidence now returns 400. No automatic note/task or action field is returned. Consumers expecting ready or note/task IDs must treat admin_hold as stop, not success-to-outreach. Native object definitions and unrelated workflows are untouched.

## Downstream read-only verification

At 22:40:40 UTC, management API reads confirm the raw bucket's public-development domain disabled and no custom domains. The event-notification API returned HTTP 404, which was not treated as an empty-rule proof. A fresh signed-in bucket Settings inspection independently showed **no event notifications defined**, no CORS policy, no bucket-lock rules, and only the existing multipart-abort lifecycle rule. No settings were changed.

The exact bound queue `api-lead-processing` has **zero consumers**; account queue listing completed one page (7/7 queues). The Worker is its one listed producer, but source has no queue send call/handler. Source has an existing ATTOM hourly monitor; it was not invoked or changed. A bounded search of local active-project Wrangler configurations found only this project naming the raw bucket. This is not proof that no unknown external client polls R2 through its own credentials.

These observations clear the configured R2-event/known-queue push path for the proposed receipt writes. They do not certify every external application or any future GHL write. Existing non-callback ingestion/provider paths and explicit stored policies retain their behavior; the release does not globally disable CRM or the existing cron. Refresh configuration observations before production release and stop if notifications/consumers/privacy changed.

## Verification and remaining gates

32 offline tests pass, including eleven bundled-Worker screening tests using synthetic records, in-memory R2 and mocked network. Tests prove missing-result rejection, all DNC outcomes held, sensitive-hold preservation, no GHL credential requirement, no outbound calls, sequential/concurrent receipt preservation, archive-failure handling, auth rejection, generic-release bypass denial, and truthful status/list readbacks. Typecheck and Wrangler dry-run pass. No provider calls or live object writes occur in tests.

This candidate resolves object-capacity dependence for evidence capture and unsafe callback side effects in source. Production remains on the earlier release until exact-head approval and release. Real provider-screening authenticity, lawful consent, independently verified contact identity and downstream acceptance before a genuine owner-approved CRM write remain separate gates. Never mark those PASS from a callback payload or from these offline tests. No automatic unhold path is introduced.
