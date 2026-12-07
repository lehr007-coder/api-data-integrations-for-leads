import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync as buildGhl } from 'esbuild';
const ghlCode = buildGhl({entryPoints:['src/ghl.ts'],bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'}).outputFiles[0].text;
const { createOrUpdateGhlContact } = await import('data:text/javascript;base64,'+Buffer.from(ghlCode).toString('base64'));

const lead = {
  tags: ['synthetic'], email: 'synthetic@example.invalid',
  leadType: 'property_enrichment', sourceProvider: 'offline-fixture',
  estimatedEquity: 100, estimatedValue: 200, leadPriorityLabel: 'review',
  complianceStatus: 'manual_review', cloudflareRecordRef: 'synthetic-reference',
};
const env = put => ({
  GHL_BASE_URL: 'https://crm.example.invalid', GHL_LOCATION_ID: 'synthetic-location',
  GHL_API_TOKEN: 'offline-fixture-not-a-credential', RAW_PAYLOADS: { put },
});

test('preserves all summary values privately without writing unverified CRM fields', async t => {
  const events = [];
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    events.push({ kind: 'fetch', payload: JSON.parse(init.body) });
    return Response.json({ contact: { id: 'synthetic-contact' } });
  });
  const result = await createOrUpdateGhlContact(env(async (key, body) => {
    events.push({ kind: 'archive', key, summary: JSON.parse(body) });
  }), lead, { ownerApprovedRelease: true });
  assert.equal(result.ok, true);
  assert.deepEqual(events.map(e => e.kind), ['archive', 'fetch']);
  assert.equal(events[0].key, 'synthetic-reference.crm-summary.json');
  assert.deepEqual(events[0].summary, {
    lead_type: 'property_enrichment', lead_source: 'offline-fixture',
    seller_equity: 100, seller_estimated_value: 200,
    lead_priority_label: 'review', compliance_status: 'manual_review',
    cloudflare_record_ref: 'synthetic-reference',
  });
  assert.equal(events[1].payload.source, 'offline-fixture');
  assert.deepEqual(events[1].payload.customFields, [
    { key: 'lead_priority_label', field_value: 'review' },
  ]);
});

test('archive failure prevents any CRM request', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new Error('unexpected CRM call'); });
  const result = await createOrUpdateGhlContact(env(async () => { throw new Error('archive unavailable'); }), lead, { ownerApprovedRelease: true });
  assert.equal(result.ok, false);
  assert.equal(fetch.mock.callCount(), 0);
});

test('missing priority does not clear an existing CRM value', async t => {
  let payload;
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    payload = JSON.parse(init.body);
    return Response.json({ contact: { id: 'synthetic-contact' } });
  });
  await createOrUpdateGhlContact(env(async () => {}), { ...lead, leadPriorityLabel: undefined }, { ownerApprovedRelease: true });
  assert.equal(Object.hasOwn(payload, 'customFields'), false);
});
