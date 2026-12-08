# Scoped evidence-report access

The optional `REPORT_READ_TOKEN` grants only `GET /records/list?review=1` using
the `x-report-token` header. It cannot authorize raw record status, ordinary
metadata listings, administration, provider execution, callbacks or CRM writes.
Review-only responses omit the raw object listing, contact payloads and storage
error diagnostics. Existing page-size, object-size and pagination bounds apply.
Record references and observed stages remain private operational information.

The credential must be independently generated, at least 32 characters, and
different from `WEBHOOK_SECRET`; otherwise this lane fails closed. Missing
configuration leaves it disabled. Existing webhook authentication and its
response contract are unchanged. No URL/query credential is accepted.

This is a proposed new, persistent read grant, not recovery of the lost webhook
credential. Its code release and creation/installation of this additional secret
require explicit owner approval. No credential is generated, stored or installed
by this PR, and no Wrangler bindings, schedule or deployment workflow changes.
Keep the value only in approved encrypted credential storage; never in Git,
logs, command arguments, screenshots, issue comments or URLs.

After exact-commit approval, install only the absent reporting credential through
the canonical secret-management process; stop if it already exists. Preserve
all existing secret names, values, resource bindings and schedule. Deploy through
the existing reviewed main-merge workflow. Verify health and anonymous rejection,
then perform bounded authenticated GETs, following cursors while recording only
aggregate counts and coverage. Do not invoke any POST, provider, admin, callback
or scheduler. Hosted acceptance is pending until that read succeeds.

This fixes reporting access only. It does not verify screening provider results,
contact identity, consent or safe CRM activation.
