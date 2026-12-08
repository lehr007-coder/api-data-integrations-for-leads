import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';

const code = buildSync({ entryPoints: ['src/index.ts'], bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' }).outputFiles[0].text;
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const readToken = 'synthetic-report-reader-only-for-tests-0001';
function fixture() {
  let reads = 0;
  const env = {
    WEBHOOK_SECRET: 'synthetic-existing-owner', REPORT_READ_TOKEN: readToken,
    RAW_PAYLOADS: {
      list: async () => { reads++; return { truncated: false, objects: [{ key: 'synthetic.admin-hold.json', size: 40, uploaded: new Date(0) }] }; },
      get: async () => { reads++; return { json: async () => ({ lead: { email: 'private@example.invalid' } }) }; },
      put: async () => { throw Error('Forbidden storage write'); }
    }
  };
  return { env, reads: () => reads };
}
function request(path, method = 'GET', token = readToken, header = 'x-report-token') {
  return new Request('https://worker.invalid' + path, { method, headers: { [header]: token } });
}

test('report credential reads sanitized review without the existing webhook key', async t => {
  t.mock.method(globalThis, 'fetch', () => { throw Error('Forbidden network'); });
  const { env } = fixture();
  delete env.WEBHOOK_SECRET;
  const response = await worker.fetch(request('/records/list?review=1'), env);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.review.records[0].disposition, 'held');
  assert.equal(body.records, undefined);
  assert.ok(!JSON.stringify(body).includes('private@example.invalid'));
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('missing, wrong and empty report credentials reject before storage', async () => {
  for (const token of ['', 'synthetic-wrong']) {
    const { env, reads } = fixture();
    assert.equal((await worker.fetch(request('/records/list?review=1', 'GET', token), env)).status, 401);
    assert.equal(reads(), 0);
  }
  const { env, reads } = fixture();
  delete env.REPORT_READ_TOKEN;
  assert.equal((await worker.fetch(request('/records/list?review=1'), env)).status, 401);
  assert.equal(reads(), 0);
});

test('weak or reused owner credentials cannot enable the read-only lane', async () => {
  for (const token of ['too-short', 'synthetic-existing-owner-credential-long-enough']) {
    const { env, reads } = fixture();
    env.REPORT_READ_TOKEN = token;
    if (token.length >= 32) env.WEBHOOK_SECRET = token;
    assert.equal((await worker.fetch(request('/records/list?review=1', 'GET', token), env)).status, 401);
    assert.equal(reads(), 0);
  }
});

test('read credential cannot authorize metadata, raw status, admin or write routes', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw Error('Forbidden network'); });
  const paths = [
    ['/records/list', 'GET'], ['/records/status?ref=synthetic', 'GET'],
    ['/admin/import-policy', 'GET'], ['/admin/import-policy', 'POST'], ['/admin/release', 'POST'],
    ['/intake/test', 'POST'], ['/intake/public-record', 'POST'],
    ['/pending/dnc/complete', 'POST'], ['/pending/skip-trace/complete', 'POST'],
    ['/providers/bridge/zillow-agent-reviews/sync-ghl', 'POST'],
    ['/providers/data-gov/request', 'POST'], ['/providers/attom/property', 'POST'],
    ['/providers/attom/batch', 'POST'], ['/providers/attom/foreclosures', 'POST'],
    ['/providers/smarty/us-street', 'POST']
  ];
  for (const [path, method] of paths) {
    const { env, reads } = fixture();
    const response = await worker.fetch(request(path, method), env);
    assert.equal(response.status, 401, path);
    assert.equal(reads(), 0, path);
  }
  assert.equal(network.mock.callCount(), 0);
});

test('read token is rejected in legacy credential headers and non-GET methods', async () => {
  const { env, reads } = fixture();
  for (const header of ['x-webhook-secret', 'authorization']) {
    assert.equal((await worker.fetch(request('/records/list?review=1', 'GET', readToken, header), env)).status, 401);
  }
  assert.equal((await worker.fetch(request('/records/list?review=1', 'POST'), env)).status, 404);
  assert.equal(reads(), 0);
});

test('existing webhook credential retains the original response contract', async () => {
  const { env } = fixture();
  const response = await worker.fetch(request('/records/list?review=1', 'GET', env.WEBHOOK_SECRET, 'x-webhook-secret'), env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).records[0].key, 'synthetic.admin-hold.json');
});

test('limited reporting failures do not expose storage exception details', async () => {
  const { env } = fixture();
  env.RAW_PAYLOADS.list = async () => { throw Error('private-storage-diagnostic'); };
  const response = await worker.fetch(request('/records/list?review=1'), env);
  assert.equal(response.status, 500);
  assert.ok(!(await response.text()).includes('private-storage-diagnostic'));
});
