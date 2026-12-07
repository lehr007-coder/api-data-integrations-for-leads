import test from 'node:test';
import assert from 'node:assert/strict';
import { readParcel } from '../scripts/miami-dade-parcel.mjs';
import { normalizeLead } from '../src/normalize.ts';
const folio='0000000000001';
const record={FOLIO:folio,TRUE_SITE_ADDR:'PUBLIC BUILDING',TRUE_SITE_CITY:'MIAMI',TRUE_SITE_ZIP_CODE:'33128-0000'};
test('reads one exact folio from official county source without owner data or credentials',async()=>{
 let calls=0;
 const r=await readParcel(folio,async(url,options)=>{
  calls++;assert.equal(url.origin,'https://gisweb.miamidade.gov');assert.equal(url.pathname,'/arcgis/rest/services/LandManagement/MD_ZoningLandManagementData/MapServer/3/query');assert.equal(url.searchParams.get('where'),`FOLIO = '${folio}'`);assert.equal(url.searchParams.get('outFields'),'FOLIO,TRUE_SITE_ADDR,TRUE_SITE_CITY,TRUE_SITE_ZIP_CODE');assert.equal(url.searchParams.get('resultRecordCount'),'2');assert.equal(url.searchParams.get('returnGeometry'),'false');assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,undefined);return Response.json({features:[{attributes:record}]});
 });
 assert.equal(calls,1);assert.equal(r.intake_payload.provider_record_id,folio);assert.equal(r.intake_payload.property_state,'FL');assert.equal(r.intake_payload.county,'Miami-Dade');assert.equal(r.intake_payload.owner_name,undefined);assert.equal(r.intake_payload.estimated_value,undefined);
 const normalized=normalizeLead(r.intake_payload,'synthetic');assert.equal(normalized.propertyAddress,'PUBLIC BUILDING');assert.equal(normalized.sourceProvider,'miami_dade_county_gis');assert.equal(normalized.leadType,'property_enrichment');assert.equal(normalized.phone,undefined);
});
test('rejects malformed folio and SQL before network access',async()=>{
 for(const id of [null,'',"1' OR 1=1",'123','12345678901234'])await assert.rejects(readParcel(id,()=>{throw Error('must not fetch');}),/folio/);
});
test('does not fabricate matches or choose duplicate records',async()=>{
 const empty=await readParcel(folio,async()=>Response.json({features:[]}));assert.equal(empty.status,'not_found');assert.equal(empty.intake_payload,undefined);
 await assert.rejects(readParcel(folio,async()=>Response.json({features:[{attributes:record},{attributes:record}]})),/ambiguous/);
 await assert.rejects(readParcel(folio,async()=>Response.json({features:[{attributes:record}],exceededTransferLimit:true})),/ambiguous/);
});
test('fails closed on HTTP, service, schema and identity errors',async()=>{
 await assert.rejects(readParcel(folio,async()=>new Response('',{status:503})),/503/);
 for(const data of [{error:{code:499}}, {}, {features:[{attributes:{...record,FOLIO:'0000000000002'}}]}, {features:[{attributes:{FOLIO:folio}}]}])await assert.rejects(readParcel(folio,async()=>Response.json(data)),/response|identity|address/);
});
test('bounds county response bytes',async()=>{
 await assert.rejects(readParcel(folio,async()=>new Response(' '.repeat(131073))),/too large/);
});

test('parcel-only payload stays held through existing intake safety gates offline',async()=>{
 const { scoreLead } = await import('../src/score.ts');
 const { evaluateCompliance, applyComplianceDecision } = await import('../src/compliance.ts');
 const { evaluateDistributionReadiness } = await import('../src/distribution-feeder.ts');
 const { evaluateImportPolicy } = await import('../src/import-policy.ts');
 const result=await readParcel(folio,async()=>Response.json({features:[{attributes:record}]}));
 const scored=scoreLead(normalizeLead(result.intake_payload,'synthetic'));
 const lead=applyComplianceDecision(scored,evaluateCompliance(scored));
 assert.equal(evaluateDistributionReadiness(lead).distribute,false);
 const missingPolicy={RAW_PAYLOADS:{get:async()=>null}};
 assert.equal((await evaluateImportPolicy(missingPolicy,lead)).allowGhlSync,false);
 const explicitContactRequired={RAW_PAYLOADS:{get:async()=>({json:async()=>({syncToGhl:true,dryRun:false,requireContactForGhl:true})})}};
 assert.equal((await evaluateImportPolicy(explicitContactRequired,lead)).allowGhlSync,false);
});
