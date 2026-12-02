import {useState} from 'react';
import NavigationShell from '../components/layout/NavigationShell';
import {createIdentity} from '../lib/identity/sovereign-identity';
export default function Onboarding(){const [status,setStatus]=useState(''),[busy,setBusy]=useState(false);return <NavigationShell title="Ritual Onboarding" boundary="LOCAL SANCTUM"><p>Create a browser-local signing identity. This is not a registered DID or network credential.</p><button disabled={busy} onClick={async()=>{setBusy(true);try{setStatus((await createIdentity()).did);}catch{setStatus('Identity creation failed');}finally{setBusy(false);}}}>Create or recover local identity</button><p role="status"><code>{status}</code></p></NavigationShell>;}
