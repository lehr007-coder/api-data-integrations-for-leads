import { pathToFileURL } from 'node:url';

// Read-only helper: no credentials, storage, CRM connection or automatic fallback.
export async function geocodeAddress(address, fetchImpl = fetch) {
  if (typeof address !== 'string' || !address.trim() || address.length > 300) throw new Error('address must contain 1–300 characters');
  const url = new URL('https://geocoding.geo.census.gov/geocoder/locations/onelineaddress');
  url.search = new URLSearchParams({ address: address.trim(), benchmark: 'Public_AR_Current', format: 'json' }).toString();
  const response = await fetchImpl(url, { method: 'GET', credentials: 'omit', redirect: 'error', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`Census returned HTTP ${response.status}`);
  if (!response.body) throw new Error('Census response body missing');
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > 131072) throw new Error('Census response too large');
    chunks.push(chunk);
  }
  const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const matches = data?.result?.addressMatches;
  if (!Array.isArray(matches) || matches.length > 5) throw new Error('Unexpected Census response');
  return {
    provider: 'us_census_geocoder', source: url.toString(), retrieved_at: new Date().toISOString(),
    benchmark: data.result.input?.benchmark?.benchmarkName || 'Public_AR_Current',
    deliverability_verified: false,
    matches: matches.map(match => {
      const { x, y } = match.coordinates || {};
      if (!Number.isFinite(x) || x < -180 || x > 180 || !Number.isFinite(y) || y < -90 || y > 90) throw new Error('Invalid Census coordinates');
      if (typeof match.matchedAddress !== 'string' || !match.matchedAddress) throw new Error('Invalid Census response address');
      return { matched_address: match.matchedAddress, longitude: x, latitude: y };
    })
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node scripts/census-geocode.mjs "public address"');
    console.log(JSON.stringify(await geocodeAddress(process.argv[2]), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
