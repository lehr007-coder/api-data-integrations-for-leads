# Smarty US Street API

## Provider

Smarty

## Authentication

Smarty server-side requests require both:

```text
SMARTY_AUTH_ID
SMARTY_AUTH_TOKEN
```

The provided numeric value has been stored as `SMARTY_AUTH_ID`. The paired `SMARTY_AUTH_TOKEN` is still required before live address validation will work.

## Worker Endpoints

```text
GET /providers/smarty/status
POST /providers/smarty/us-street
```

The status route reports whether both credentials are configured without exposing their values.

Example validation request:

```json
{
  "street": "1600 Pennsylvania Ave NW",
  "city": "Washington",
  "state": "DC",
  "zipcode": "20500",
  "candidates": 1
}
```

## Current Status

- [x] `SMARTY_AUTH_ID` stored in Cloudflare
- [ ] `SMARTY_AUTH_TOKEN` stored in Cloudflare
- [x] Worker status route added
- [x] Worker US street validation route added
- [ ] Live validation approved


## Original credential mismatch diagnosis — December 7, 2026

The May 28 source commit `c7cd111` above explicitly records a **numeric** supplied value being stored as SMARTY_AUTH_ID. In the signed-in Smarty account, the one saved server key pair created May 28 has an Auth ID that was privately copied, checked in memory and confirmed to have UUID format, not numeric. The clipboard was cleared, the value was discarded, and no credential was printed or saved. Therefore the documented original numeric assignment cannot match this saved pair. Do not call the numeric account identifier a valid API Auth ID or install the paired token against that unverified legacy value. The exact stored secret's current contents remain unreadable; no current-value comparison is claimed.

The observed Smarty subscription is expired with no current entitlement. The existing key remains unchanged. Correction/installation and subscription recovery are separate owner-approved actions; no paid lookup or renewal is justified here. For the bounded free address-geocoding use case, use [the tested Census helper](census.md), which needs neither Smarty credential and does not verify deliverability or property facts.
