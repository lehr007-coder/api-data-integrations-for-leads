import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateImportPolicy, resetImportPolicy } from '../src/import-policy.ts';

const lead = { leadType: 'property_enrichment', email: 'synthetic@example.invalid', tags: [], complianceStatus: 'approved' };
const envWith = object => ({ RAW_PAYLOADS: { get: async () => object } });

for (const [name, object] of [
  ['missing', null],
  ['unreadable', { json: async () => { throw new Error('invalid JSON'); } }],
  ['empty', { json: async () => ({}) }],
  ['partial', { json: async () => ({ syncToGhl: true }) }],
]) {
  test(`${name} policy cannot enable CRM sync`, async () => {
    assert.equal((await evaluateImportPolicy(envWith(object), lead)).allowGhlSync, false);
  });
}

test('explicit enabled policy still allows an eligible contact', async () => {
  const env = envWith({ json: async () => ({ syncToGhl: true, dryRun: false }) });
  assert.equal((await evaluateImportPolicy(env, lead)).allowGhlSync, true);
});

test('reset returns and stores a non-writing policy', async () => {
  let stored;
  const policy = await resetImportPolicy({ RAW_PAYLOADS: {
    put: async (_key, body) => { stored = JSON.parse(body); },
  } });
  assert.equal(policy.syncToGhl, false);
  assert.equal(stored.syncToGhl, false);
  assert.equal(stored.dryRun, true);
});
