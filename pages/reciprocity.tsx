import {useState} from 'react';
import Head from 'next/head';
export default function Reciprocity(){
 const [amount,setAmount]=useState('10000');
 const [bps,setBps]=useState(5000);
 const n=Number(amount);
 const valid=/^\d+$/.test(amount)&&Number.isSafeInteger(n)&&n>=0;
 const a=valid?Number((BigInt(n)*BigInt(bps)+5000n)/10000n):0;
 const money=(c:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
 return <main style={{maxWidth:720,margin:'auto',padding:32,fontFamily:'system-ui',lineHeight:1.6}}>
 <Head><title>Reciprocity | Synthsara</title></Head>
 <p>FUNCTIONAL PROOF — LOCAL CALCULATOR</p><h1>Economy of WORTH: material reciprocity</h1>
 <p>WORTH is non-transferable recognition. This calculator models separate contractual compensation. No data is submitted or stored; no payment is initiated.</p>
 <label htmlFor="amount">Proposed contract value (USD cents)</label><br/>
 <input id="amount" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value)}/><br/>
 <label htmlFor="share">Architect share: {bps/100}%</label><br/>
 <input id="share" type="range" min={0} max={10000} step={100} value={bps} onChange={e=>setBps(Number(e.target.value))}/>
 {valid?<dl><dt>Architect</dt><dd>{money(a)}</dd><dt>Other contributor</dt><dd>{money(n-a)}</dd><dt>Total</dt><dd>{money(n)}</dd></dl>:<p role="alert">Enter a nonnegative safe integer in cents.</p>}
 <p>Example shares only; actual terms require all parties' agreement and verified licensing. This is not a payment service or Gate Zero authorization.</p><a href="/">Return to Synthsara</a>
 </main>
}
