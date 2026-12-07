import { pathToFileURL } from 'node:url';

// Read-only property metadata; never invokes intake or forwards credentials.
export async function readParcel(folio, fetchImpl = fetch) {
  if (typeof folio !== 'string' || !/^\d{13}$/.test(folio)) throw new Error('folio must contain exactly 13 digits');
  const url = new URL('https://gisweb.miamidade.gov/arcgis/rest/services/LandManagement/MD_ZoningLandManagementData/MapServer/3/query');
  url.search = new URLSearchParams({ f: 'json', where: `FOLIO = '${folio}'`, outFields: 'FOLIO,TRUE_SITE_ADDR,TRUE_SITE_CITY,TRUE_SITE_ZIP_CODE', returnGeometry: 'false', resultRecordCount: '2', orderByFields: 'OBJECTID ASC' }).toString();
  const response = await fetchImpl(url, { method: 'GET', credentials: 'omit', redirect: 'error', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`County returned HTTP ${response.status}`);
  if (!response.body) throw new Error('County response body missing');
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > 131072) throw new Error('County response too large');
    chunks.push(chunk);
  }
  const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (data.error || !Array.isArray(data.features)) throw new Error('Invalid county response');
  if (data.exceededTransferLimit || data.features.length > 1) throw new Error('County parcel response ambiguous; manual review required');
  const result = { provider: 'miami_dade_county_gis', source: url.toString(), retrieved_at: new Date().toISOString(), crm_write_performed: false };
  if (!data.features.length) return { ...result, status: 'not_found' };
  const row = data.features[0].attributes;
  if (row?.FOLIO !== folio) throw new Error('County parcel identity mismatch');
  if (typeof row.TRUE_SITE_ADDR !== 'string' || !row.TRUE_SITE_ADDR.trim()) throw new Error('County parcel address missing');
  for (const key of ['TRUE_SITE_CITY', 'TRUE_SITE_ZIP_CODE']) {
    if (row[key] != null && typeof row[key] !== 'string') throw new Error('Invalid county response');
  }
  return { ...result, status: 'matched', intake_payload: {
    lead_type: 'property_enrichment', source_provider: result.provider, provider_record_id: folio,
    property_address: row.TRUE_SITE_ADDR.trim(), property_city: row.TRUE_SITE_CITY || undefined,
    property_state: 'FL', property_zip: row.TRUE_SITE_ZIP_CODE || undefined, county: 'Miami-Dade'
  } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node scripts/miami-dade-parcel.mjs 13-digit-folio');
    console.log(JSON.stringify(await readParcel(process.argv[2]), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
