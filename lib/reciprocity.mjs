// Functional proof only. WORTH is recognition, never currency.
export function allocate(total, shares) {
  if (!Number.isSafeInteger(total) || total < 0 || !Array.isArray(shares) || !shares.length) throw Error('Invalid settlement');
  const ids = new Set();
  let sum = 0;
  for (const s of shares) {
    if (typeof s.id !== 'string' || !s.id.trim() || ids.has(s.id) || !Number.isInteger(s.bps) || s.bps < 0 || s.bps > 10000) throw Error('Invalid share');
    ids.add(s.id); sum += s.bps;
  }
  if (sum !== 10000) throw Error('Shares must total 10000 basis points');
  const rows = shares.map(s => {
    const n = BigInt(total) * BigInt(s.bps);
    return {id:s.id, cents:Number(n/10000n), remainder:Number(n%10000n)};
  });
  let left = total - rows.reduce((a,s)=>a+s.cents,0);
  rows.sort((a,b)=>b.remainder-a.remainder || (a.id<b.id?-1:a.id>b.id?1:0));
  for(let i=0;i<left;i++) rows[i].cents++;
  return rows.map(({id,cents})=>({id,cents}));
}
export function quote(contract) {
  if (!contract || contract.consent !== true || contract.harmReview !== 'pass' || typeof contract.licenseRef !== 'string' || !contract.licenseRef.trim() || typeof contract.contributionRef !== 'string' || !contract.contributionRef.trim()) throw Error('Gate denied');
  return {status:'PROPOSED_NOT_PAID', currency:'USD', allocations:allocate(contract.totalCents,contract.shares)};
}

export function creatorSettlement(total, contributors) {
  if (!Array.isArray(contributors) || contributors.some(s=>!s || ['treasury','overhead','contributors'].includes(s.id))) throw Error('Invalid contributors');
  const pools=allocate(total,[{id:'contributors',bps:8000},{id:'treasury',bps:1000},{id:'overhead',bps:1000}]);
  const pool=pools.find(s=>s.id==='contributors').cents;
  return {contributors:allocate(pool,contributors), treasury:pools.find(s=>s.id==='treasury').cents, overhead:pools.find(s=>s.id==='overhead').cents};
}
export function proposedSettlement(contract) {
  if (!contract || contract.consent !== true || contract.harmReview !== 'pass' || typeof contract.licenseRef !== 'string' || !contract.licenseRef.trim() || typeof contract.contributionRef !== 'string' || !contract.contributionRef.trim()) throw Error('Gate denied');
  return {status:'PROPOSED_NOT_PAID',currency:'USD',...creatorSettlement(contract.totalCents,contract.shares)};
}
