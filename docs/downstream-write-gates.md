# Downstream write gates

Automatic intake, ATTOM and Bridge contact upserts now share the same final policy decision immediately before the CRM write. Missing, unreadable, disabled and dry-run policies fail closed. Only approved compliance status without manual-review markers can automatically sync.

Bridge checks policy before its provider reads and checks again after mapping. Key-only lookups defer only the contact-presence check until provider data is mapped; they do not bypass enabled/dry-run/type/compliance checks. A denied final write returns an unsuccessful response.

The authenticated owner `/admin/release` retains its existing explicit override for non-screening holds. It passes an internal option; a request-supplied `admin-release-approved` tag cannot enable that option. `screening-evidence-only` always prevents the shared contact writer, including the owner override.

Offline regression tests reproduce the former bypasses using synthetic records and mocked network/storage. These checks prove code behavior, not provider eligibility, real screening accuracy, deployment acceptance, or absence of external polling consumers. No CRM writes, messages or workflows are needed to run them.
