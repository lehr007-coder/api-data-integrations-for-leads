import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';

async function moduleFrom(path) {
  const code = buildSync({entryPoints:[path],bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'}).outputFiles[0].text;
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
}
const { createOrUpdateGhlContact } = await moduleFrom('src/ghl.ts');
const { default: worker } = await moduleFrom('src/index.ts');
const lead = {leadType:'property_enrichment',email:'synthetic@example.invalid',tags:[],complianceStatus:'approved',cloudflareRecordRef:'synthetic'};
function fixture() {
  const objects = new Map([
    ['admin/import-policy.json',{syncToGhl:true,dryRun:false,allowedLeadTypes:['property_enrichment']}],
    ['synthetic.admin-hold.json',{lead}],
  ]);
  return {objects,env:{WEBHOOK_SECRET:'offline-fixture',GHL_API_TOKEN:'offline-fixture',GHL_BASE_URL:'https://crm.example.invalid',GHL_LOCATION_ID:'synthetic-location',
    DEDUPE_KV:{get:async()=>null,put:async()=>{}},
    RAW_PAYLOADS:{get:async key=>objects.has(key)?{json:async()=>objects.get(key)}:null,put:async(key,value)=>objects.set(key,JSON.parse(value))}}};
}
test('successful HTTP without a nonempty contact ID is an uncertain sync, never retried', async t => {
  for (const body of [{}, {contact:{id:''}}, {contact:{id:12}}]) {
    const network=t.mock.method(globalThis,'fetch',async()=>Response.json(body));
    const result=await createOrUpdateGhlContact(fixture().env,lead);
    assert.equal(result.ok,false);
    assert.equal(network.mock.callCount(),1);
    network.mock.restore();
  }
});
test('supported contact ID response shapes retain successful mapping', async t => {
  for (const body of [{contact:{id:'synthetic-contact'}},{id:'synthetic-contact'},{contactId:'synthetic-contact'}]) {
    const network=t.mock.method(globalThis,'fetch',async()=>Response.json(body));
    const result=await createOrUpdateGhlContact(fixture().env,lead);
    assert.equal(result.ok,true); assert.equal(result.contactId,'synthetic-contact');
    network.mock.restore();
  }
});
test('intake and owner release expose downstream rejection instead of success', async t => {
  for (const [path,body] of [
    ['/intake/test',{lead_type:'property_enrichment',email:lead.email}],
    ['/admin/release',{cloudflareRecordRef:'synthetic'}],
  ]) {
    const network=t.mock.method(globalThis,'fetch',async()=>Response.json({error:'synthetic rejection'},{status:400}));
    const response=await worker.fetch(new Request('https://worker.example.invalid'+path,{method:'POST',headers:{'x-webhook-secret':'offline-fixture','content-type':'application/json'},body:JSON.stringify(body)}),fixture().env);
    const result=await response.json();
    assert.equal(result.ok,false,path); assert.equal(response.status,409,path);
    assert.equal(result.ghl.ok,false); assert.equal(network.mock.callCount(),1);
    network.mock.restore();
  }
});
