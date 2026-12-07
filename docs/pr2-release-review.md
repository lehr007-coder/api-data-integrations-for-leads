# PR #2 release review — December 7, 2026

Target: `api-data-integrations-for-leads`, Cloudflare account
`0424a0a1799c8b3b7f0947a4e3a202ba`, through the existing main-push deployment.
Do not merge before owner release approval: merging deploys production.

## Reviewed behavior

- Missing/unreadable/reset import policy defaults to no sync and dry-run.
  Stored explicitly enabled policies retain their behavior.
- Native identity/address/source fields are unchanged. Only the existing
  priority custom field is sent when populated; Ylopo-owned and unverified
  fields are not used. All seven summary values, when present, are stored in
  existing R2 before a CRM request. Archive failure blocks the request.
- Existing intake, ATTOM, DNC, skip-trace, admin-release and Zillow-review
  callers share this writer. No caller signature or return type changes.
- CI and deploy run ten synthetic offline tests and type checking. Deployment
  uses the committed lockfile with lifecycle scripts disabled. `keep_vars=true`
  preserves installed vars; no credentials are installed or rotated. Account ID
  is pinned, and a read-only preflight rejects a replacement KV namespace or
  wrong account before deployment. Unavailable metadata also blocks release.

## Recorded baseline — recheck immediately before release

Active version: `e9132a80-8b98-413e-a0c0-b4484374a1ac`, 100% traffic,
deployment `1434bcfe-3a3d-484f-bd58-452c929ae74b` (May 28).
This is the recorded recovery candidate, not automatic rollback authorization.

Read-only Cloudflare metadata: 12 bindings, seven secret names, existing
DEDUPE_KV / RAW_PAYLOADS / LEAD_QUEUE resources. Binding fingerprint:
`bc353b5e1211eb492f865fcc69253164947a16f6dcde5b6c8494f756ef96a3d2`.
Hourly cron remains `0 * * * *`; this PR does not invoke or disable it.
No binding IDs, location or service destinations are changed by the PR.

## Release and acceptance boundary

After exact-head approval, recheck main/head and baseline, merge only that head,
watch the main deployment and tests, then compare all bindings/secret names and
the active version with the deployment log. Verify only GET health and denial
of unauthorized intake; never POST to `/intake/test` for release verification.
Stop on config drift or a failed check; do not replay a release or rotate keys.

No production write, CRM operation, workflow invocation or message has been
performed in this review. Tests and dry compilation use no live credentials.
The mapping change is tested source behavior, not live CRM acceptance. Summary
fields retained only in Cloudflare are not searchable as CRM custom fields;
new CRM fields would require a separate approved write. Assignment safety,
pipeline/custom-object acceptance and vendor eligibility remain separate gates.
