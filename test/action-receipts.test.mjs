import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';

const code = buildSync({ entryPoints: ['src/ghl.ts'], bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' }).outputFiles[0].text;
const { createGhlContactNote, createGhlContactTask, createReadyLeadActions } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const env = { GHL_BASE_URL: 'https://crm.example.invalid', GHL_API_TOKEN: 'offline-fixture' };
const lead = { leadType: 'property_enrichment', cloudflareRecordRef: 'synthetic-reference', tags: [], complianceStatus: 'approved' };

for (const [kind, call] of [
  ['note', () => createGhlContactNote(env, 'synthetic-contact', 'Synthetic note')],
  ['task', () => createGhlContactTask(env, 'synthetic-contact', lead)],
]) {
  test(`${kind}: a 2xx without a valid ID is uncertain, not success or a retry`, async t => {
    for (const body of [{}, { [kind]: { id: '' } }, { [kind]: { id: '   ' } }, { [kind]: { id: 12 } }, { id: {} }, { [`${kind}Id`]: false }]) {
      const network = t.mock.method(globalThis, 'fetch', async () => Response.json(body));
      const result = await call();
      assert.equal(result.ok, false);
      assert.equal(result[`${kind}Id`], undefined);
      assert.match(result.error, /independent review/i);
      assert.match(result.error, /do not retry/i);
      assert.equal(network.mock.callCount(), 1);
      network.mock.restore();
    }
  });
  test(`${kind}: all existing valid response shapes remain accepted`, async t => {
    for (const body of [{ [kind]: { id: 'synthetic-id' } }, { id: 'synthetic-id' }, { [`${kind}Id`]: 'synthetic-id' }]) {
      const network = t.mock.method(globalThis, 'fetch', async () => Response.json(body));
      assert.deepEqual(await call(), { ok: true, [`${kind}Id`]: 'synthetic-id' });
      assert.equal(network.mock.callCount(), 1);
      network.mock.restore();
    }
  });
  test(`${kind}: empty and malformed 2xx bodies cannot confirm creation`, async t => {
    for (const body of ['', '<html>unavailable</html>']) {
      const network = t.mock.method(globalThis, 'fetch', async () => new Response(body));
      assert.equal((await call()).ok, false);
      assert.equal(network.mock.callCount(), 1);
      network.mock.restore();
    }
  });
}

test('an uncertain note cannot produce an overall successful action receipt', async t => {
  const network = t.mock.method(globalThis, 'fetch', async url => Response.json(url.endsWith('/notes') ? {} : { task: { id: 'synthetic-task' } }));
  const result = await createReadyLeadActions(env, 'synthetic-contact', lead);
  assert.equal(result.ok, false);
  assert.equal(result.noteId, undefined);
  assert.equal(result.taskId, 'synthetic-task');
  assert.equal(result.errors.length, 1);
  assert.equal(network.mock.callCount(), 2);
});
