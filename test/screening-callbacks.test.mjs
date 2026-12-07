import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
const code=buildSync({entryPoints:['src/index.ts'],bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'}).outputFiles[0].text;
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const ref='synthetic-record';
function fixture({policy=true,sensitive=false,token=true}={}) {
 const payload={owner_name:'Synthetic Fixture',email:'fixture@example.invalid',property_address:'SYNTHETIC BUILDING',lead_type:sensitive?'probate':'property_enrichment'};
 const objects=new Map([[`${ref}.json`,{payload}],[`${ref}.attom.json`,{payload}]]);
 if(policy)objects.set('admin/import-policy.json',{syncToGhl:true,dryRun:false,requireContactForGhl:true});
 const env={WEBHOOK_SECRET:'offline-fixture-only',GHL_BASE_URL:'https://crm.example.invalid',GHL_LOCATION_ID:'synthetic-location',...(token?{GHL_API_TOKEN:'offline-fixture-only'}:{}),RAW_PAYLOADS:{get:async key=>objects.has(key)?{json:async()=>objects.get(key)}:null,put:async(key,value)=>objects.set(key,JSON.parse(value))}};
 return {env,objects};
}
function request(path,body,authorized=true){return new Request('https://worker.example.invalid'+path,{method:'POST',headers:{'Content-Type':'application/json',...(authorized?{'x-webhook-secret':'offline-fixture-only'}:{})},body:JSON.stringify(body)});}
function forbidNetwork(t){return t.mock.method(globalThis,'fetch',async()=>Response.json({contact:{id:'synthetic-contact'},id:'synthetic-action'}));}
test('missing DNC result or evidence is rejected without network or storage writes',async t=>{
 const network=forbidNetwork(t);
 for(const body of [{cloudflareRecordRef:ref},{cloudflareRecordRef:ref,dnc_status:'clear'},{cloudflareRecordRef:ref,dnc_status:'clear',provider:'manual'}]){
  const {env,objects}=fixture();const size=objects.size;const response=await worker.fetch(request('/pending/dnc/complete',body),env);assert.equal(response.status,400);assert.equal(objects.size,size);
 }
 assert.equal(network.mock.callCount(),0);
});
test('all DNC outcomes stay evidence-only even when stored policy enables CRM',async t=>{
 const network=forbidNetwork(t);
 for(const status of ['clear','blocked','direct_mail_only']){
  const {env,objects}=fixture();const response=await worker.fetch(request('/pending/dnc/complete',{cloudflareRecordRef:ref,dnc_status:status,provider:'synthetic-screening',result_id:'fixture-1',tags:['api-feed-distribution-ready']}),env);
  assert.equal(response.status,200);const data=await response.json();assert.equal(data.route,'admin_hold');assert.equal(data.importPolicy.allowGhlSync,false);assert.equal(data.action,undefined);assert.equal(data.lead.tags.includes('api-feed-distribution-ready'),false);
  assert.equal(data.lead.complianceStatus,status==='blocked'?'blocked':'needs_review');assert.ok(objects.has(`${ref}.dnc-complete.json`));assert.ok(objects.has(data.evidenceRef));
 }
 assert.equal(network.mock.callCount(),0);
});
test('DNC clear preserves sensitive review and does not certify provider verification',async t=>{
 const network=forbidNetwork(t);const {env}=fixture({sensitive:true});const r=await worker.fetch(request('/pending/dnc/complete',{cloudflareRecordRef:ref,dnc_status:'clear',provider:'synthetic',result_id:'fixture-1'}),env);const d=await r.json();assert.equal(d.lead.complianceStatus,'needs_review');assert.ok(d.lead.tags.includes('manual-review-only'));assert.equal(d.providerVerified,false);assert.equal(network.mock.callCount(),0);
});
test('skip trace records evidence without CRM credentials or calls and never certifies contact identity',async t=>{
 const network=forbidNetwork(t);const {env,objects}=fixture({token:false});const r=await worker.fetch(request('/pending/skip-trace/complete',{cloudflareRecordRef:ref,email:'append@example.invalid',tags:['api-feed-distribution-ready']}),env);assert.equal(r.status,200);const d=await r.json();assert.equal(d.route,'admin_hold');assert.equal(d.importPolicy.allowGhlSync,false);assert.equal(d.contactIdentityVerified,false);assert.equal(d.lead.tags.includes('api-feed-distribution-ready'),false);assert.ok(objects.has(d.evidenceRef));assert.equal(network.mock.callCount(),0);
});
test('replay retains distinct evidence receipts without automatic CRM actions',async t=>{
 const network=forbidNetwork(t);const {env,objects}=fixture();const body={cloudflareRecordRef:ref,dnc_status:'clear',provider:'synthetic',result_id:'fixture-1'};const receipts=[];
 for(let i=0;i<2;i++){const r=await worker.fetch(request('/pending/dnc/complete',body),env);assert.equal(r.status,200);receipts.push((await r.json()).evidenceRef);}
 assert.notEqual(receipts[0],receipts[1]);assert.ok(receipts.every(k=>objects.has(k)));assert.equal(network.mock.callCount(),0);
});
test('unauthorized callbacks reject before storage reads or downstream calls',async t=>{
 const network=forbidNetwork(t);const {env,objects}=fixture();const size=objects.size;
 env.RAW_PAYLOADS.get=async()=>{throw Error('Unauthorized storage read');};
 for(const path of ['/pending/dnc/complete','/pending/skip-trace/complete'])assert.equal((await worker.fetch(request(path,{cloudflareRecordRef:ref},false),env)).status,401);
 assert.equal(objects.size,size);assert.equal(network.mock.callCount(),0);
});
test('generic admin release cannot bypass a screening hold',async t=>{
 const network=forbidNetwork(t);const {env}=fixture();
 const r=await worker.fetch(request('/pending/dnc/complete',{cloudflareRecordRef:ref,dnc_status:'clear',provider:'synthetic',result_id:'fixture-1'}),env);assert.equal(r.status,200);
 const release=await worker.fetch(request('/admin/release',{cloudflareRecordRef:ref,tags:['api-feed-distribution-ready','admin-release-approved']}),env);assert.equal(release.status,409);assert.equal(network.mock.callCount(),0);
});
test('concurrent callbacks retain receipts without creating CRM notes/tasks',async t=>{
 const network=forbidNetwork(t);const {env,objects}=fixture();const body={cloudflareRecordRef:ref,dnc_status:'clear',provider:'synthetic',result_id:'fixture-1'};
 const responses=await Promise.all([worker.fetch(request('/pending/dnc/complete',body),env),worker.fetch(request('/pending/dnc/complete',body),env)]);
 const data=await Promise.all(responses.map(r=>r.json()));assert.notEqual(data[0].evidenceRef,data[1].evidenceRef);assert.ok(data.every(d=>objects.has(d.evidenceRef)));assert.equal(network.mock.callCount(),0);
});
test('archive failure preserves previous compatibility snapshot and returns failure',async t=>{
 const network=forbidNetwork(t);const {env,objects}=fixture();objects.set(`${ref}.dnc-complete.json`,{previous:true});const originalPut=env.RAW_PAYLOADS.put;
 env.RAW_PAYLOADS.put=async(key,value)=>{if(key.includes('.screening/'))throw Error('archive unavailable');return originalPut(key,value);};
 const r=await worker.fetch(request('/pending/dnc/complete',{cloudflareRecordRef:ref,dnc_status:'clear',provider:'synthetic',result_id:'fixture-1'}),env);assert.equal(r.status,500);assert.deepEqual(objects.get(`${ref}.dnc-complete.json`),{previous:true});assert.equal(network.mock.callCount(),0);
});
test('existing record reads expose evidence provenance and classify receipt keys correctly',async t=>{
 const network=forbidNetwork(t);const {env,objects}=fixture();
 const r=await worker.fetch(request('/pending/dnc/complete',{cloudflareRecordRef:ref,dnc_status:'clear',provider:'synthetic',result_id:'fixture-1'}),env);const d=await r.json();
 const headers={'x-webhook-secret':'offline-fixture-only'};
 const status=await (await worker.fetch(new Request(`https://worker.example.invalid/records/status?cloudflareRecordRef=${ref}`,{headers}),env)).json();assert.equal(status.stages.dnc.evidenceRef,d.evidenceRef);assert.equal(status.stages.dnc.providerVerified,false);
 env.RAW_PAYLOADS.list=async()=>({truncated:false,objects:[{key:d.evidenceRef,size:1,uploaded:new Date()}]});
 const list=await (await worker.fetch(new Request('https://worker.example.invalid/records/list',{headers}),env)).json();assert.equal(list.records[0].stage,'screeningEvidence');assert.equal(list.records[0].cloudflareRecordRef,ref);assert.equal(network.mock.callCount(),0);
});
test('new screening hold is not hidden by a historical ready-action snapshot',async t=>{
 const network=forbidNetwork(t);const {env,objects}=fixture();objects.set(`${ref}.ghl-ready-actions.json`,{action:{ok:true}});
 await worker.fetch(request('/pending/dnc/complete',{cloudflareRecordRef:ref,dnc_status:'clear',provider:'synthetic',result_id:'fixture-1'}),env);
 const r=await worker.fetch(new Request(`https://worker.example.invalid/records/status?cloudflareRecordRef=${ref}`,{headers:{'x-webhook-secret':'offline-fixture-only'}}),env);assert.equal((await r.json()).currentRoute,'admin_hold');assert.equal(network.mock.callCount(),0);
});
