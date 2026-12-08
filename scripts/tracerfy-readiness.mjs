import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

// Manual readiness only: the live host has no billable POST execution path.
async function request(url, options, fetchImpl) {
  const r=await fetchImpl(url,{...options,credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok) throw new Error(`Tracerfy HTTP ${r.status}`);
  if(!r.body) throw new Error('Tracerfy body missing');
  let size=0;const chunks=[];
  for await(const c of r.body){size+=c.byteLength;if(size>131072)throw new Error('Tracerfy response too large');chunks.push(c);}
  let d;
  try{d=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new Error('Tracerfy JSON invalid');}
  const id=r.headers.get('x-request-id');
  if(!id || id.length>160 || !/^[\w-]+$/.test(id) || d.meta?.request_id!==id || typeof d.meta?.timestamp!=='string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(d.meta.timestamp) || !Number.isFinite(Date.parse(d.meta.timestamp)))throw new Error('Tracerfy response correlation invalid');
  const normalized=new Date(d.meta.timestamp).toISOString();
  if(normalized.replace(/\.\d+Z$/,'Z')!==d.meta.timestamp.replace(/\.\d+Z$/,'Z'))throw new Error('Tracerfy timestamp correlation invalid');
  d.meta.timestamp=normalized;
  return d;
}
export async function checkAccount(token,fetchImpl=fetch){
  if(typeof token!=='string'||!token.trim()||/[\r\n]/.test(token))throw new Error('Tracerfy credential missing or invalid');
  const d=await request('https://www.tracerfy.com/v2/api/analytics/usage/',{method:'GET',headers:{Authorization:`Bearer ${token}`,'User-Agent':'TLT-Intake-Readiness/1.0'}},fetchImpl);
  const b=d.balance;
  if(!Number.isSafeInteger(d.account?.id)||d.account.id<=0||!Number.isSafeInteger(b?.credits)||b.credits<0)throw new Error('Tracerfy account schema invalid');
  if(b.negative_credits!==0||b.negative_dollars!==0||b.auto_topup?.enabled!==false||b.auto_topup?.has_payment_method!==false)throw new Error('Tracerfy billing protection requires review');
  return {provider:'tracerfy',status:b.credits>=10?'PREPAID_BALANCE_PRESENT':'NEEDS_CREDITS',account_id:d.account.id,credits:b.credits,request_id:d.meta.request_id,timestamp:d.meta.timestamp,live_lookup_enabled:false,crm_write_allowed:false};
}
const phone=v=>typeof v==='string'?v.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,''):'';
export async function checkSandbox(fetchImpl=fetch){
  const headers={Authorization:'Bearer sandbox_test_token','Content-Type':'application/json','User-Agent':'TLT-Intake-Readiness/1.0'};
  const target={address:'123 Main St',city:'Austin',state:'TX',zip:'78701',find_owner:true};
  const t=await request('https://mock.tracerfy.com/v1/api/trace/lookup/',{method:'POST',headers,body:JSON.stringify(target)},fetchImpl);
  if(['address','city','state','zip'].some(k=>t[k]!==target[k]))throw new Error('Tracerfy property correlation mismatch');
  if(t.hit!==true||!Array.isArray(t.persons)||t.persons.length!==1)throw new Error('Tracerfy match missing or ambiguous');
  const p=phone(t.persons[0]?.phones?.[0]?.number);
  if(!/^\d{10}$/.test(p))throw new Error('Tracerfy matched phone missing');
  const d=await request('https://mock.tracerfy.com/v2/api/dnc/lookup/',{method:'POST',headers,body:JSON.stringify({phone:p})},fetchImpl);
  if(phone(d.phone)!==p)throw new Error('Tracerfy DNC phone correlation mismatch');
  if(d.hit!==true||['national_dnc','state_dnc','litigator','is_clean'].some(k=>typeof d[k]!=='boolean')||!Array.isArray(d.state_dnc_list)||d.state_dnc_list.some(s=>typeof s!=='string'||!/^[A-Z]{2}$/.test(s))||d.state_dnc!==(d.state_dnc_list.length>0)||d.is_clean!==!(d.national_dnc||d.state_dnc||d.litigator))throw new Error('Tracerfy DNC flags missing or inconsistent');
  if([t,d].some(x=>!Number.isInteger(x.credits_deducted)||x.credits_deducted<0||x.credits_deducted>5))throw new Error('Tracerfy credit quote mismatch');
  return {provider:'tracerfy',status:'PASS',environment:'provider-hosted-sandbox',synthetic:true,real_acceptance:false,record_reference:'tlt-qa-intake-synthetic',trace_request_id:t.meta.request_id,dnc_request_id:d.meta.request_id,trace_timestamp:t.meta.timestamp,dnc_timestamp:d.meta.timestamp,phone_fingerprint:createHash('sha256').update(p).digest('hex'),correlated_phone:true,route:'admin_hold',crm_write_allowed:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const mode=process.argv.length===3?process.argv[2]:'';
    if(!['--sandbox','--preflight'].includes(mode))throw new Error('Usage: tracerfy-readiness.mjs --sandbox | --preflight (free GET; TRACERFY_API_KEY from approved environment)');
    console.log(JSON.stringify(mode==='--sandbox'?await checkSandbox():await checkAccount(process.env.TRACERFY_API_KEY),null,2));
  }catch(error){console.error(error.message);process.exitCode=1;}
}
