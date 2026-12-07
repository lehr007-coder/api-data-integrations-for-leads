# Intake field readiness — December 7, 2026

Read-only source and native HighLevel UI review for location
`SeZr4YCwEZ50IcWqylkQ` (The Home Owners Listing Team). No contact data or field
definitions were changed. Source: the seven custom-field keys in `src/ghl.ts`.

| Requested contact key | Settled native custom-field search result | Acceptance |
| --- | --- | --- |
| `lead_type` | Exact `contact.lead_type` exists, labeled `Ylopo \| lead_type`, in Ylopo Dashboards | Ownership conflict; do not repurpose |
| `lead_source` | Two related results, neither exact | Not verified |
| `seller_equity` | Only `contact.ylopo__seller_equity` | Exact key not found; do not substitute Ylopo field |
| `seller_estimated_value` | `contact.ylopo__seller_estimated_value` and `contact.seller_estimated_value_avm` | Neither is the exact requested key |
| `lead_priority_label` | Exact `contact.lead_priority_label`, Single line, Contact folder | Presence verified; write behavior not tested |
| `compliance_status` | Only `custom_objects.tos_transaction.tos_compliance_status` | Wrong entity; not a contact mapping |
| `cloudflare_record_ref` | Explicit no-results response | Exact key not found |

Searches used the unfiltered All objects inventory (1,228 fields), with settled
result counts: 3, 2, 1, 2, 2, 1 and 0 respectively. They are bounded UI search
evidence, not an exported census or an API-write test. No edit/save/create action
was used; the search was cleared afterward. Pipeline and object mappings remain
unverified. The separate existing MCP's custom-field and pipeline reads returned
401 Invalid Private Integration token; no credential was replaced or exposed.

## Implemented storage mapping (PR #2, not yet released)

Follow the existing data strategy without creating or repurposing CRM fields:

- Native contact identity/address fields are unchanged; lead source uses the
  native `source` property already present in the payload.
- Only the exact existing `lead_priority_label` custom field is sent, and only
  when nonempty. No empty-value clearing or Ylopo-field substitution occurs.
- All seven summary values are retained in existing private `RAW_PAYLOADS` R2
  storage at `<cloudflareRecordRef>.crm-summary.json` before any contact request.
  If this archive write fails, no CRM request is attempted. The existing
  authenticated record-access boundary remains unchanged.

This resolves the unsafe payload mapping without losing summary values or
changing CRM field definitions, bindings or integrations. It deliberately does
not make the missing values available as new searchable CRM custom fields.
Existing explicitly enabled policies remain enabled; only fallback/reset
defaults change. Reset therefore disables sync instead of enabling it.

Offline synthetic tests verify archive/payload contents, archive-before-request,
no request on archive failure and no priority clearing. Real CRM acceptance and
downstream workflow effects remain untested; do not submit a lead to production
to manufacture acceptance. Main merges automatically deploy production with its
existing hourly schedule, so release requires separate approval.
