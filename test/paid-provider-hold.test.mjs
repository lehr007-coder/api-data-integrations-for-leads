import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
const code = buildSync({ entryPoints: ['src/index.ts'], bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' }).outputFiles[0].text;
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
function fixture(policy) {
  let writes = 0;
  const env = {
    WEBHOOK_SECRET: 'offline-fixture-only', ATTOM_API_KEY: 'offline-fixture-only',
    SMARTY_AUTH_ID: 'offline-fixture-only', SMARTY_AUTH_TOKEN: 'offline-fixture-only',
    GHL_API_TOKEN: 'offline-fixture-only', GHL_LOCATION_ID: 'synthetic-location',
    ATTOM_FORECLOSURE_SEARCHES: JSON.stringify([{ name: 'synthetic', params: { postalcode: '00000' } }]),
    RAW_PAYLOADS: {
      get: async key => key === 'admin/import-policy.json' && policy ? { json: async () => policy } : null,
      put: async () => { writes++; }
    }
  };
  return { env, writes: () => writes };
}
const paths = [
  ['/providers/attom/property', { address: 'SYNTHETIC ONLY' }],
  ['/providers/attom/batch', { items: [{ address: 'SYNTHETIC ONLY' }] }],
  ['/providers/attom/foreclosures', { params: { postalcode: '00000' } }],
  ['/providers/smarty/us-street', { street: 'SYNTHETIC ONLY' }]
];
function request(path, body, authorized = true) {
  return new Request('https://worker.example.invalid' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(authorized ? { 'x-webhook-secret': 'offline-fixture-only' } : {}) }, body: JSON.stringify(body) });
}
for (const [name, policy] of [['absent', undefined], ['CRM-enabled', { syncToGhl: true, dryRun: false }]]) {
  test(`paid routes are held with ${name} CRM policy and cannot fetch or store`, async t => {
    const network = t.mock.method(globalThis, 'fetch', async () => Response.json({ property: [], candidates: [] }));
    const f = fixture(policy);
    for (const [path, body] of paths) {
      const response = await worker.fetch(request(path, body), f.env);
      assert.equal(response.status, 423, path);
      const result = await response.json();
      assert.equal(result.held, true); assert.equal(result.ok, false);
      assert.equal(result.code, 'PROVIDER_ENTITLEMENT_UNVERIFIED');
    }
    assert.equal(network.mock.callCount(), 0); assert.equal(f.writes(), 0);
  });
  test(`scheduled monitor is held with ${name} CRM policy and makes no external or storage calls`, async t => {
    const network = t.mock.method(globalThis, 'fetch', async () => Response.json({ property: [] }));
    const f = fixture(policy); const pending = [];
    await worker.scheduled({}, f.env, { waitUntil: promise => pending.push(promise) });
    const results = await Promise.all(pending);
    assert.equal(results.length, 1); assert.equal(results[0].held, true); assert.equal(results[0].skipped, true);
    assert.equal(network.mock.callCount(), 0); assert.equal(f.writes(), 0);
  });
}
test('held routes still authenticate before disclosing provider state', async t => {
  const network = t.mock.method(globalThis, 'fetch', async () => { throw Error('Unexpected network'); });
  const f = fixture();
  for (const [path, body] of paths) assert.equal((await worker.fetch(request(path, body, false), f.env)).status, 401);
  assert.equal(network.mock.callCount(), 0); assert.equal(f.writes(), 0);
});
test('status remains available and separates configured credentials from execution eligibility', async t => {
  const network = t.mock.method(globalThis, 'fetch', async () => { throw Error('Unexpected network'); });
  const f = fixture();
  for (const provider of ['attom', 'smarty']) {
    const response = await worker.fetch(new Request('https://worker.example.invalid/providers/' + provider + '/status'), f.env);
    assert.equal(response.status, 200); const result = await response.json();
    assert.equal(result.configured, true); assert.equal(result.executionHeld, true);
    assert.equal(JSON.stringify(result).includes('offline-fixture-only'), false);
  }
  assert.equal(network.mock.callCount(), 0);
});
