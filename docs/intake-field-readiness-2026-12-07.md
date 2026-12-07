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

The safe-policy default fix does not solve these mappings or authorize a live
import. Keep CRM acceptance held until field ownership, approved destination
keys/IDs and downstream effects are established. Do not create new fields, map
similar names, reuse Ylopo fields, or submit a synthetic lead to production to
manufacture acceptance. Existing explicitly enabled policies remain enabled;
the proposed fix changes fallback/reset defaults, not installed policy data.
