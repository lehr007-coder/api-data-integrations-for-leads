# Free read-only Census address geocoding

## Use now

From this checkout with Node 24:

```sh
node scripts/census-geocode.mjs "115 S Andrews Ave, Fort Lauderdale, FL 33301"
```

One HTTPS GET to the fixed official Census geocoder, no key, account, card, subscription, storage, intake POST, CRM connection or automatic fallback. No production deployment is needed for this command. It does not modify the existing Worker or its credentials/bindings. Supply only a public or separately authorized address; do not send customer data without the corresponding data-sharing approval.

This is geocoding (address-range match and coordinates), **not** USPS deliverability validation, ownership verification, valuation, equity, a foreclosure feed, DNC screening or permission to contact anyone. It does not replace Smarty/ATTOM's full service or create lead records. No new provider route is installed; do not add Census to the generic Data.gov route, which would forward its unrelated key.

## Verified eligibility and live receipt

The [Census API documentation](https://geocoding.geo.census.gov/geocoder/Geocoding_Services_API.html) publishes the unauthenticated single-record endpoint and its parameters. The [FCC's Census Geocoder guidance](https://help.bdc.fcc.gov/hc/en-us/articles/5341095744283-How-to-Use-the-Census-Geocoder) describes the tool as free. No paid reseller, API registration, free trial, billing contract or overage mechanism is involved in this direct endpoint.

Live bounded read on December 7, 2026, at 22:25:51 UTC:

- Public input: 115 S Andrews Ave, Fort Lauderdale, FL 33301.
- Benchmark: Public_AR_Current.
- HTTP 200; one returned match: 115 S ANDREWS AVE, FORT LAUDERDALE, FL, 33301.
- Returned longitude -80.143545552146, latitude 26.121940274483 (Census address-range result; not a surveyed location).
- deliverability_verified=false; no CRM write or stored payload.

The returned current benchmark can change as Census updates its data. The receipt verifies this one request, not future uptime, exhaustive address coverage or postal validity. This helper performs one request, with a 20-second deadline, 128-KiB response cap, at most five matches, no redirects/retries, and no credentials. Unknown/no-match responses do not fabricate a result.

## Offline verification

`npm test` includes five Census helper tests for fixed GET-only destination/no auth, invalid input rejection, no match, HTTP/schema/coordinate failures and response-size bounds. Existing intake tests remain in the same suite: 15 total tests pass; typecheck passes. Unit tests use synthetic public-address fixtures and mocked HTTP only.
