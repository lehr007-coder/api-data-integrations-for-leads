# Private R2 intake review

The existing authenticated `GET /records/list?review=1` supports evidence review without adding native CRM objects. It uses the existing webhook authentication and R2 binding; it creates no provider calls, storage writes, CRM records, notifications or new permissions.

Use the normal secret header privately, never in the URL. `limit` defaults to 25 and is capped at 100 objects. Follow the returned `cursor` while `truncated` is true. Each report covers only its listed object page, which can split one record across pages. It is not a global count or a complete lifecycle. `latestObservedStage` means the newest R2 upload on that page, not an independently verified business event. `complete` only describes whether that page was fully readable with no continuation; filtered requests do not establish whole-bucket coverage.

The review returns record references, stage/upload metadata, held/review-required disposition and presence-only provenance flags. It omits lead payloads, contact identities, arbitrary reasons and raw provider/result identifiers. Screening is always `unverified` when observed, even if a stored callback asserts verification. Neither a callback, a DNC-clear assertion nor a ready-action snapshot establishes consent or authorizes outreach. Resolve independent evidence separately.

At most 100 bodies are inspected sequentially; objects over 256 KiB are not read and count as unreadable. Missing/malformed objects count as unreadable with `complete:false`, without exposing their exception text. Normal `/records/list` remains metadata-only. Responses are marked `no-store`.

Offline tests exercise authentication before R2 access, bounded pagination, incomplete reads, metadata-only compatibility, privacy and untrusted screening assertions. Hosted acceptance remains separate; merging main triggers production and requires release approval.
