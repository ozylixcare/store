// One typed save password covers every write a single click sends, and the
// panel asks again only when the server says the proof is no longer good.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const core=fs.readFileSync(__dirname+'/../scripts/admin-core.js','utf8');
const api=fs.readFileSync(__dirname+'/../scripts/admin-api.js','utf8');
const apiFetchSrc=core.slice(core.indexOf('async function apiFetch('),core.indexOf('// ═══════════════════════════════════════════════\n// OPTIMISTIC',core.indexOf('async function apiFetch(')));
const proofSrc=api.slice(api.indexOf('let __proof = null'),api.indexOf('function azSessionUser()'));
(async()=>{
  let prompts=0,issued=0,valid=new Set(),sent=[];
  const json=(b,status=200)=>new Response(JSON.stringify(b),{status,headers:{'content-type':'application/json'}});
  const ctx=vm.createContext({authToken:'tok',API:'https://api.test',Response,Headers,AbortSignal,setTimeout,Date,window:{},
    sessionStorage:{getItem:()=> 'tok'},localStorage:{getItem:()=>null,setItem(){}},tokenIsExpired:()=>false,doLogout(){},
    fetch:async(u,o)=>{const p=o.headers['X-Password-Proof'];sent.push([o.method,u,p]);return (o.method||'GET')==='GET'||valid.has(p)?json({ok:true}):json({error:'Save-password confirmation required',code:'save-proof-required'},401);}});
  vm.runInContext(proofSrc+'\n'+apiFetchSrc+`
    async function confirmCriticalAction(text, actionFn){ __test.prompts++; const p='P'+(++__test.issued); __test.valid.add(p); azRememberProof(p, 600); return actionFn(p); }`,ctx);
  ctx.__test={get prompts(){return prompts},set prompts(v){prompts=v},get issued(){return issued},set issued(v){issued=v},valid};
  // Removing a banner: four writes, one password.
  for(const k of ['/api/upload/image/x.webp','/api/admin/site-media/home.banner.2','/api/admin/site-media/home.banner.2.alt','/api/admin/site-media/home.banner.2.link'])
    assert.equal((await ctx.apiFetch(k,{method:'DELETE'})).status,200);
  assert.equal(prompts,1);assert.ok(sent.every(s=>s[2]==='P1'));
  // Writes fired together share one dialog.
  ctx.azForgetProof();prompts=0;
  const rs=await Promise.all([1,2,3].map(i=>ctx.apiFetch('/api/public/content',{method:'PUT',body:'{}'})));
  assert.ok(rs.every(r=>r.status===200));assert.equal(prompts,1);
  // Server refuses the remembered proof (expired / session changed): ask once, then carry on.
  valid.clear();prompts=0;
  assert.equal((await ctx.apiFetch('/api/settings',{method:'PUT',body:'{}'})).status,200);assert.equal(prompts,1);
  assert.equal((await ctx.apiFetch('/api/settings',{method:'PUT',body:'{}'})).status,200);assert.equal(prompts,1);
  // Reads never ask, and the proof never touches storage.
  sent=[];await ctx.apiFetch('/api/admin/stats');assert.equal(sent[0][2],undefined);
  assert.doesNotMatch(proofSrc,/localStorage|sessionStorage/);
  console.log('PASS: one save password per click, shared dialog for parallel writes, re-ask only on server refusal, memory-only proof');
})().catch(e=>{console.error(e);process.exitCode=1});
