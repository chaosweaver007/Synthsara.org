import test from 'node:test';
import assert from 'node:assert/strict';
// Test-only synchronous model. No cryptography, persistence, or payment.
function fixture({verify,revoked=()=>false,now=()=>100}){
 const consumed=new Set();
 return p=>{
  try {
   if(!p || p.version!=='settlement-v1' || !p.issuer || !p.executionDomain || !p.nonce || !p.digest || !p.zkpProof || !p.harmCheckSig || !Number.isSafeInteger(p.expiry) || p.expiry<=now() || revoked(p) || verify(p)!==true) return 'DENIED';
   const key=JSON.stringify([p.issuer,p.executionDomain,p.nonce]);
   if(consumed.has(key))return 'REPLAY_ATTEMPT_BLOCKED';
   consumed.add(key);
   return 'SIMULATED_CONSUMPTION';
  }catch{return 'DENIED';}
 };
}
const grant={version:'settlement-v1',issuer:'test-issuer',executionDomain:'test-domain',nonce:'test-nonce',digest:'test-digest',expiry:101,zkpProof:'fixture-only',harmCheckSig:'fixture-only'};
const verify=p=>p.digest===grant.digest && p.zkpProof===grant.zkpProof && p.harmCheckSig===grant.harmCheckSig;
test('same grant cannot be consumed twice in fixture',()=>{const run=fixture({verify});assert.equal(run(grant),'SIMULATED_CONSUMPTION');assert.equal(run(grant),'REPLAY_ATTEMPT_BLOCKED');});
test('same nonce with changed digest is blocked even if verifier accepts',()=>{const run=fixture({verify:()=>true});run(grant);assert.equal(run({...grant,digest:'different'}),'REPLAY_ATTEMPT_BLOCKED');});
test('missing, expired, altered or revoked grant denied',()=>{const run=fixture({verify});for(const p of [null,{...grant,expiry:100},{...grant,digest:'altered'},{...grant,zkpProof:''}])assert.equal(run(p),'DENIED');assert.equal(fixture({verify,revoked:()=>true})(grant),'DENIED');});
test('unavailable verifier fails closed',()=>assert.equal(fixture({verify:()=>{throw Error('offline')}})(grant),'DENIED'));
