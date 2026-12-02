import test from 'node:test';
import assert from 'node:assert/strict';
import {allocate,previewPools} from '../lib/reciprocity.mjs';
const shares=[{id:'architect',bps:5000},{id:'developer',bps:5000}];
const contract={consent:true,harmReview:'pass',licenseRef:'example-license',contributionRef:'example-contribution',totalCents:101,shares};
test('conserves every cent and deterministic ties',()=>assert.deepEqual(allocate(101,shares),[{id:'architect',cents:51},{id:'developer',cents:50}]));
test('rejects invalid shares',()=>{for(const s of [[],[{id:'a',bps:9999}],[{id:'a',bps:5000},{id:'a',bps:5000}]]) assert.throws(()=>allocate(100,s));});
test('rejects invalid amounts',()=>{for(const n of [-1,0.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1]) assert.throws(()=>allocate(n,shares));});
test('gate fails closed',()=>{for(const patch of [{consent:false},{harmReview:'unknown'},{licenseRef:''},{contributionRef:''}]) assert.throws(()=>proposedSettlement({...contract,...patch}));});
test('quote never claims payment',()=>assert.equal(proposedSettlement(contract).status,'PROPOSED_NOT_PAID'));
test('large integer conservation',()=>assert.equal(allocate(Number.MAX_SAFE_INTEGER,shares).reduce((a,b)=>a+b.cents,0),Number.MAX_SAFE_INTEGER));

import {creatorSettlement,proposedSettlement} from '../lib/reciprocity.mjs';
test('80/10/10 with no founder levy',()=>assert.deepEqual(creatorSettlement(1000000,[{id:'artist',bps:10000}]),{contributors:[{id:'artist',cents:800000}],treasury:100000,overhead:100000}));
test('conservation across zero and fractional pools',()=>{for(let n=0;n<1000;n++){const s=creatorSettlement(n,[{id:'a',bps:3333},{id:'b',bps:3333},{id:'c',bps:3334}]);assert.equal(s.contributors.reduce((a,b)=>a+b.cents,0)+s.treasury+s.overhead,n);}});
test('proposed settlement denies absent consent',()=>assert.throws(()=>proposedSettlement({...contract,consent:false})));
test('reserved pool identity denied',()=>assert.throws(()=>creatorSettlement(100,[{id:'treasury',bps:10000}])));

test('preview matches settlement pools',()=>{for(let n=0;n<1000;n++){const p=Object.fromEntries(previewPools(n).map(x=>[x.id,x.cents]));const s=creatorSettlement(n,[{id:'artist',bps:10000}]);assert.deepEqual(p,{contributors:s.contributors[0].cents,treasury:s.treasury,overhead:s.overhead});}});
