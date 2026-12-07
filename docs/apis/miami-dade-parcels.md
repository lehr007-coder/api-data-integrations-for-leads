# Free property source: Miami-Dade County GIS parcels

## Selected use

First qualified source for **read-only property enrichment**: Miami-Dade County's official parcel query. This is property/public-record metadata, not geocoding. No account, key, subscription, trial or paid bulk-download purchase is required for the verified public GET endpoint. No automatic ingestion or CRM write is enabled.

Run from this checkout with Node 24:

```sh
node scripts/miami-dade-parcel.mjs 0141370230020
```

This helper performs one fixed-host, exact-folio HTTPS GET; queries at most two rows to detect ambiguous identities; requests no owners, phone numbers or emails; and returns an intake-shaped payload to stdout only. It does not POST to intake, persist records, add tags, create contacts/objects, run workflows or send messages. It does not read any credential or change keys, bindings or integrations. It is usable without merging or deploying the Worker.

## Publisher, access and terms

- [County Open Data Hub](https://opendata.miamidade.gov/) provides developer API access with county data disclaimers.
- [Official county parcel layer](https://gisweb.miamidade.gov/arcgis/rest/services/LandManagement/MD_ZoningLandManagementData/MapServer/3?f=pjson) identifies layer 3 as Parcel with FOLIO, situs address, city and ZIP fields and Query capability. The helper selects only those four fields.
- [Public Parcel item](https://www.arcgis.com/home/item.html?id=347bce97227c4b54b04a3e626b558950) is published by MDPublisher, credited to Miami-Dade County GIS Technical Support Group, access=public. Its metadata resolves to `https://services.arcgis.com/8Pc9XBTAsYuxx9Ny/arcgis/rest/services/Parcelpoly_gdb/FeatureServer`; that service independently identifies the same item and layer 0 Parcel_poly. Its listed capability is Query; layer Query/Extract. No edit endpoint was used.
- Item terms supply data as-is, disclaim completeness/accuracy and suitability for surveying or site-specific commitments. Preserve source and retrieval time and verify authoritative records before consequential decisions. Published update cadence is not proof of each record's freshness.
- This is separate from the [paid property-appraiser bulk-download library](https://bbs.miamidadepa.gov/), which charges per file. No file purchase, account creation, export job or request for a paid product occurred.

## Live read-only verification

December 7, 2026:

1. At 22:29:43 UTC an exact public-government-address query returned HTTP 200 and folio `0141370230020`.
2. At 22:30:20 UTC the committed helper's exact-folio read returned HTTP 200 / one match: `111 NW 1 ST`, `MIAMI`, `33128-0000`. Output preserves state FL and county Miami-Dade from the source jurisdiction, source provider `miami_dade_county_gis`, the unchanged leading-zero folio, source query URL and retrieval timestamp.
3. At 22:30:26 UTC the publisher's public Parcel_poly dataset returned HTTP 200 and the same folio. MOD_DATE was null: no per-record update date is claimed.

Metadata reads and these three bounded queries used no auth, key, card, credit, write call or customer record. The record's owner names were neither requested nor retained. Live records stay outside fixtures; tests use synthetic folios and a generic public-building address.

## Intake mapping

| Published source | Intake payload |
|---|---|
| FOLIO | provider_record_id (string, preserve leading zeros) |
| TRUE_SITE_ADDR | property_address |
| TRUE_SITE_CITY | property_city |
| TRUE_SITE_ZIP_CODE | property_zip |
| Fixed publisher jurisdiction | property_state=FL; county=Miami-Dade |
| Fixed source/record purpose | source_provider=miami_dade_county_gis; lead_type=property_enrichment |

No owner identity, email, phone, marketing consent, equity, value, sale, foreclosure, DNC or other absent facts are inferred. Source ID stays in the returned payload; any future ingestion must preserve it in the existing raw-evidence archive because NormalizedLead does not itself carry provider_record_id. A county parcel record is not a verified seller lead or authorization for contact creation/outreach. Actual CRM ingestion, object mapping and downstream safety remain separately gated.

## Safety and verification

Five new offline tests cover fixed GET-only host/fields/no credentials, strict 13-digit folio validation, absent/ambiguous matches, HTTP/ArcGIS/schema/identity failures, byte limit, and compatibility with existing normalizeLead. Full suite: 20 tests pass; typecheck passes. The helper caps response bytes at 128 KiB and deadline at 20 seconds; no redirects, retries, pagination or bulk sweep. Service uptime and all-record coverage are not certified by this one property check. No production code route, cron, policy or allowlist changed.
