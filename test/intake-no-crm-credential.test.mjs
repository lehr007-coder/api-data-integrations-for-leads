import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
const code=buildSync({entryPoints:['src/index.ts'],bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'}).outputFiles[0].text;
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const payload={lead_type:'property_enrichment',owner_name:'Synthetic Fixture',email:'fixture@example.invalid',property_address:'SYNTHETIC'};
function fixture(policy){
 const objects=new Map(policy?[['admin/import-policy.json',policy]]:[]);const dedupe=new Map();
 return {objects,dedupe,env:{WEBHOOK_SECRET:'offline-fixture',GHL_BASE_URL:'https://crm.example.invalid',GHL_LOCATION_ID:'synthetic-location',DEDUPE_KV:{get:async k=>dedupe.get(k)||null,put:async(k,v)=>dedupe.set(k,v)},RAW_PAYLOADS:{get:async k=>objects.has(k)?{json:async()=>objects.get(k)}:null,put:async(k,v)=>objects.set(k,JSON.parse(v))}}};
}
function request(){return new Request('https://worker.example.invalid/intake/test',{method:'POST',headers:{'x-webhook-secret':'offline-fixture','content-type':'application/json'},body:JSON.stringify(payload)});}
test('disabled or dry-run intake archives and holds without a CRM credential or outbound call',async t=>{
 const network=t.mock.method(globalThis,'fetch',async()=>{throw Error('Network forbidden');});
 for(const policy of [undefined,{syncToGhl:false,dryRun:false},{syncToGhl:true,dryRun:true}]){
  const {env,objects}=fixture(policy);const r=await worker.fetch(request(),env);const d=await r.json();
  assert.equal(r.status,200);assert.equal(d.route,'admin_hold');assert.equal(d.importPolicy.allowGhlSync,false);
  assert.ok(objects.has(d.cloudflareRecordRef+'.json'));assert.ok(objects.has(d.cloudflareRecordRef+'.admin-hold.json'));
 }
 assert.equal(network.mock.callCount(),0);
});
test('enabled live CRM policy still returns 503 without a CRM credential and makes no outbound call',async t=>{
 const network=t.mock.method(globalThis,'fetch',async()=>{throw Error('Network forbidden');});
 const {env,objects,dedupe}=fixture({syncToGhl:true,dryRun:false,allowedLeadTypes:['property_enrichment']});const r=await worker.fetch(request(),env);const d=await r.json();
 assert.equal(r.status,503);assert.equal(d.ok,false);assert.equal(d.error,'GHL_API_TOKEN is not configured.');assert.equal(network.mock.callCount(),0);assert.equal(dedupe.size,0);assert.equal(objects.size,1);
});
test('archive failure leaves no dedupe marker so a recovered retry can archive and hold',async t=>{
 const network=t.mock.method(globalThis,'fetch',async()=>{throw Error('Network forbidden');});
 const {env,objects}=fixture();const put=env.RAW_PAYLOADS.put;let fail=true;
 env.RAW_PAYLOADS.put=async(k,v)=>{if(fail)throw Error('Synthetic storage outage');return put(k,v);};
 let r=await worker.fetch(request(),env);assert.equal(r.status,500);assert.equal(objects.size,0);
 fail=false;r=await worker.fetch(request(),env);let d=await r.json();assert.equal(r.status,200);assert.equal(d.duplicate,false);assert.equal(d.route,'admin_hold');assert.ok(objects.has(d.cloudflareRecordRef+'.json'));
 const size=objects.size;r=await worker.fetch(request(),env);d=await r.json();assert.equal(d.duplicate,true);assert.equal(objects.size,size);assert.equal(network.mock.callCount(),0);
});
test('uncertain CRM response retains its dedupe marker and cannot trigger a second create',async t=>{
 const network=t.mock.method(globalThis,'fetch',async()=>Response.json({unexpected:'synthetic response'}));
 const {env,objects}=fixture({syncToGhl:true,dryRun:false,allowedLeadTypes:['property_enrichment']});env.GHL_API_TOKEN='offline-fixture';
 let r=await worker.fetch(request(),env);let d=await r.json();assert.equal(r.status,409);assert.equal(d.ok,false);assert.ok(objects.has(d.cloudflareRecordRef+'.json'));
 r=await worker.fetch(request(),env);d=await r.json();assert.equal(d.duplicate,true);assert.equal(network.mock.callCount(),1);
});
