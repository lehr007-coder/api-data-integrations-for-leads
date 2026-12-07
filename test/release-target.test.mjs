import test from 'node:test';
import assert from 'node:assert/strict';
import { validateReleaseTarget } from '../scripts/release-target.mjs';

const account = '0424a0a1799c8b3b7f0947a4e3a202ba';
const id = '0123456789abcdef0123456789abcdef';
const config = `binding = "DEDUPE_KV"\nid = "${id}"`;
const bindings = [{ name: 'DEDUPE_KV', type: 'kv_namespace', namespace_id: id }];

test('release target accepts only the existing namespace and pinned account', () => {
  assert.doesNotThrow(() => validateReleaseTarget(config, account, bindings));
  assert.throws(() => validateReleaseTarget(config, 'wrong-account', bindings), /account_mismatch/);
  assert.throws(() => validateReleaseTarget(config, account, []), /namespace_mismatch/);
  assert.throws(() => validateReleaseTarget(config.replace(id, 'ADD_KV_NAMESPACE_ID'), account, bindings), /namespace_mismatch/);
  assert.throws(() => validateReleaseTarget(config.replace(id, 'f'.repeat(32)), account, bindings), /namespace_mismatch/);
});
