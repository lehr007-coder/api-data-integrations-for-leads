import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
const code=buildSync({entryPoints:['src/index.ts'],bundle:true,write:false,platform:'node',format:'esm'}).outputFiles[0].text;
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
function fixture(){
 const data=new Map([
 ['synthetic.json',{payload:{email:'private@example.invalid'}}],
 ['synthetic.screening/dnc-receipt.json',{providerVerified:true,input:{provider:'untrusted',result_id:'private-result'},payload:{email:'private@example.invalid'}}],
 ['synthetic.admin-hold.json',{decision:{reason:'private reason'},lead:{tags:['screening-evidence-only']}}]
 ]);
 const calls=[];const env={WEBHOOK_SECRET:'offline-test',RAW_PAYLOADS:{list:async options=>{calls.push(options);return {truncated:true,cursor:'next-page',objects:[...data.keys()].map((key,i)=>({key,size:10,uploaded:new Date(1000*i)}))};},get:async key=>({json:async()=>data.get(key)}),put:async()=>{throw Error('unexpected write');}}};
 return {env,calls};
}
function req(authorized=true){return new Request('https://worker.invalid/records/list?review=1&limit=999&cursor=previous',{headers:authorized?{'x-webhook-secret':'offline-test'}:{}});}
test('review page is authenticated before storage access',async()=>{const {env,calls}=fixture();assert.equal((await worker.fetch(req(false),env)).status,401);assert.equal(calls.length,0);});
test('review reports bounded page scope, held screening and provenance without trusting callback assertions',async t=>{
 t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected provider call');});const {env,calls}=fixture();const r=await worker.fetch(req(),env);assert.equal(r.status,200);const body=await r.json();assert.equal(calls[0].limit,100);assert.equal(calls[0].cursor,'previous');assert.equal(body.truncated,true);assert.equal(body.cursor,'next-page');assert.equal(body.review.scope,'listed_page_only');assert.equal(body.review.complete,false);assert.equal(body.review.objectsInspected,3);assert.equal(body.review.records[0].latestObservedStage,'adminHold');assert.equal(body.review.records[0].screeningAcceptance,'unverified');assert.equal(body.review.records[0].disposition,'held');assert.equal(body.review.records[0].providerOrResultReferencePresent,true);assert.ok(!JSON.stringify(body.review).includes('private'));assert.equal(r.headers.get('cache-control'),'no-store');
});
test('oversized or unreadable objects are reported incomplete without fetching oversized body',async()=>{
 const {env}=fixture();let reads=0;env.RAW_PAYLOADS.list=async()=>({truncated:false,objects:[{key:'synthetic.dnc-complete.json',size:262145,uploaded:new Date()}]});env.RAW_PAYLOADS.get=async()=>{reads++;throw Error('sensitive storage diagnostic');};
 const body=await (await worker.fetch(req(),env)).json();assert.equal(body.review.complete,false);assert.equal(body.review.unreadableObjects,1);assert.equal(reads,0);assert.ok(!JSON.stringify(body).includes('sensitive'));
});
test('ordinary list stays metadata-only and does not read bodies',async()=>{
 const {env}=fixture();env.RAW_PAYLOADS.get=async()=>{throw Error('unexpected body read');};const body=await (await worker.fetch(new Request('https://worker.invalid/records/list',{headers:{'x-webhook-secret':'offline-test'}}),env)).json();assert.equal(body.ok,true);assert.equal(body.review,undefined);
});
test('malformed retained evidence counts as unreadable without exposing diagnostics',async()=>{
 const {env}=fixture();env.RAW_PAYLOADS.list=async()=>({truncated:false,objects:[{key:'synthetic.dnc-complete.json',size:20,uploaded:new Date()}]});env.RAW_PAYLOADS.get=async()=>({json:async()=>{throw Error('private payload');}});
 const body=await (await worker.fetch(req(),env)).json();assert.equal(body.review.complete,false);assert.equal(body.review.unreadableObjects,1);assert.ok(!JSON.stringify(body).includes('private payload'));
});
