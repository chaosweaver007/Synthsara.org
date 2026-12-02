import {useState} from 'react';
import Head from 'next/head';
import {previewPools} from '../lib/reciprocity.mjs';
export default function Reciprocity(){
 const [amount,setAmount]=useState('1000000');
 const n=Number(amount);
 const valid=/^\d+$/.test(amount)&&Number.isSafeInteger(n)&&n>=0;
 const pools=valid?previewPools(n):[];
 const money=(c:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
 return <main style={{maxWidth:720,margin:'auto',padding:32,fontFamily:'system-ui',lineHeight:1.6}}>
 <Head><title>Reciprocity | Synthsara</title></Head>
 <p>PROTOTYPE — LOCAL CALCULATOR</p><h1>Economy of WORTH: material reciprocity</h1>
 <p>WORTH is recognition, not currency. Proposed creator-first contract allocation; no payment or data submission.</p>
 <label htmlFor="amount">Contract value (USD cents)</label><br/>
 <input id="amount" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value)}/>
 {valid?<dl>{['Contributors and creators (80%)','Community treasury (10%)','Operations (10%)'].map((label,i)=><div key={label}><dt>{label}</dt><dd>{money(pools.find(p=>p.id===['contributors','treasury','overhead'][i])!.cents)}</dd></div>)}<dt>Total</dt><dd>{money(n)}</dd></dl>:<p role="alert">Enter a nonnegative safe integer in cents.</p>}
 <p>No automatic founder levy. Individual contributor shares require agreed contractual terms. The 10/10 subdivision is proposed, not ratified. No Gate Zero authorization or payment is performed.</p><a href="/">Return to Synthsara</a>
 </main>
}
