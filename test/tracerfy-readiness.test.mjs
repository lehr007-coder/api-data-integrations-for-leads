import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAccount, checkSandbox } from '../scripts/tracerfy-readiness.mjs';
const meta=id=>({request_id:id,timestamp:'2026-12-08T15:00:00Z'});
const response=(body,id,status=200)=>Response.json({...body,meta:meta(id)},{status,headers:{'x-request-id':id}});
const account={account:{id:15002},balance:{credits:0,negative_credits:0,negative_dollars:0,auto_topup:{enabled:false,has_payment_method:false}}};
const trace={hit:true,address:'123 Main St',city:'Austin',state:'TX',zip:'78701',credits_deducted:5,persons:[{phones:[{number:'2025550100'}]}]};
const dnc={hit:true,phone:'2025550100',national_dnc:false,state_dnc:false,state_dnc_list:[],litigator:false,is_clean:true,credits_deducted:5};
test('live preflight uses only the fixed free GET and reports zero-credit gate',async()=>{
 let calls=0;const r=await checkAccount('synthetic-key',async(u,o)=>{calls++;assert.equal(u,'https://www.tracerfy.com/v2/api/analytics/usage/');assert.equal(o.method,'GET');assert.equal(o.redirect,'error');return response(account,'acct');});
 assert.equal(calls,1);assert.equal(r.status,'NEEDS_CREDITS');assert.equal(r.account_id,15002);assert.equal(r.live_lookup_enabled,false);
});
test('preflight rejects billing exposure, malformed account and invalid credential before lookup',async()=>{
 for(const a of [{...account,balance:{...account.balance,auto_topup:{enabled:true,has_payment_method:true}}},{}, {...account,balance:{...account.balance,negative_credits:1}}])await assert.rejects(checkAccount('synthetic-key',async()=>response(a,'acct')),/account|billing/);
 await assert.rejects(checkAccount('',()=>{throw Error('must not fetch');}),/credential/);
});
test('provider sandbox chains exactly one returned phone and preserves synthetic/hold status',async()=>{
 const calls=[];const r=await checkSandbox(async(u,o)=>{calls.push(u);assert.equal(new URL(u).origin,'https://mock.tracerfy.com');assert.equal(o.method,'POST');assert.equal(o.redirect,'error');assert.equal(o.headers.Authorization,'Bearer sandbox_test_token');if(calls.length===1)return response(trace,'trace');assert.deepEqual(JSON.parse(o.body),{phone:'2025550100'});return response(dnc,'dnc');});
 assert.equal(calls.length,2);assert.equal(r.status,'PASS');assert.equal(r.synthetic,true);assert.equal(r.real_acceptance,false);assert.equal(r.crm_write_allowed,false);assert.equal(r.route,'admin_hold');assert.equal(JSON.stringify(r).includes('2025550100'),false);
});
test('no-match, ambiguous people and missing phones cannot produce acceptance or a second call',async()=>{
 for(const t of [{...trace,hit:false,persons:[]},{...trace,persons:[{phones:[]}]},{...trace,persons:[...trace.persons,...trace.persons]}]){let n=0;await assert.rejects(checkSandbox(async()=>{n++;return response(t,'trace');}),/match|ambiguous|phone/);assert.equal(n,1);}
});
test('rejects mismatched request ID, property, DNC phone and contradictory flags',async()=>{
 await assert.rejects(checkSandbox(async()=>Response.json({...trace,meta:meta('a')},{headers:{'x-request-id':'b'}})),/correlation/);
 await assert.rejects(checkSandbox(async()=>response({...trace,city:'Miami'},'trace')),/property/);
 for(const d of [{...dnc,phone:'2025550101'},{...dnc,national_dnc:true},{...dnc,state_dnc_list:['FL']},{...dnc,litigator:undefined}]){let n=0;await assert.rejects(checkSandbox(async()=>++n===1?response(trace,'trace'):response(d,'dnc')),/phone|flags/);}
});
test('rejects provider errors and oversized responses without leaking bodies',async()=>{
 await assert.rejects(checkSandbox(async()=>new Response('sensitive-provider-error',{status:402})),/^Error: Tracerfy HTTP 402$/);
 await assert.rejects(checkSandbox(async()=>new Response(' '.repeat(131073))),/too large/);
});
test('malformed provider JSON is rejected without printing its contents',async()=>{
 await assert.rejects(checkSandbox(async()=>new Response('private@example.com invalid json')),/^Error: Tracerfy JSON invalid$/);
});
test('provider timestamps must be ISO strings and cannot export arbitrary text',async()=>{
 for(const timestamp of [['2026-12-08T15:00:00Z'],'2026-12-08 (private@example.com)',null,'2026-02-31T15:00:00Z'])await assert.rejects(checkAccount('synthetic-key',async()=>Response.json({...account,meta:{request_id:'acct',timestamp}},{headers:{'x-request-id':'acct'}})),/correlation/);
});
