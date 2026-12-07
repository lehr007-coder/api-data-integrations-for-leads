import test from 'node:test';
import assert from 'node:assert/strict';
import { geocodeAddress } from '../scripts/census-geocode.mjs';
const response = () => Response.json({result:{addressMatches:[{matchedAddress:'PUBLIC BUILDING, FL, 33301',coordinates:{x:-80.14,y:26.12}}]}});
test('uses one fixed unauthenticated read and returns geocoding only',async()=>{
 let calls=0;
 const result=await geocodeAddress('Public building, FL',async(url,options)=>{
  calls++;assert.equal(url.origin,'https://geocoding.geo.census.gov');assert.equal(url.pathname,'/geocoder/locations/onelineaddress');assert.equal(url.searchParams.get('address'),'Public building, FL');
  assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,undefined);return response();
 });
 assert.equal(calls,1);assert.equal(result.provider,'us_census_geocoder');assert.equal(result.deliverability_verified,false);assert.equal(result.matches[0].longitude,-80.14);
});
test('rejects invalid input before fetching',async()=>{
 for(const address of ['',null,'x'.repeat(301)])await assert.rejects(geocodeAddress(address,()=>{throw Error('must not fetch');}),/address/);
});
test('handles no match without inventing an address',async()=>{
 const r=await geocodeAddress('Public building',async()=>Response.json({result:{addressMatches:[]}}));assert.deepEqual(r.matches,[]);
});
test('rejects HTTP errors, malformed responses and invalid coordinates',async()=>{
 await assert.rejects(geocodeAddress('Public building',async()=>new Response('',{status:429})),/429/);
 await assert.rejects(geocodeAddress('Public building',async()=>Response.json({})),/response/);
 await assert.rejects(geocodeAddress('Public building',async()=>Response.json({result:{addressMatches:[{matchedAddress:'x',coordinates:{x:999,y:0}}]}})),/coordinates/);
});
test('bounds the response body',async()=>{
 await assert.rejects(geocodeAddress('Public building',async()=>new Response(' '.repeat(131073))),/too large/);
});
