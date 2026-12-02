import {useEffect,useState} from 'react';
import NavigationShell from '../components/layout/NavigationShell';
import {loadIdentity} from '../lib/identity/sovereign-identity';
export default function Mirror(){const [status,setStatus]=useState('Loading');useEffect(()=>{loadIdentity().then(i=>setStatus(i?.did??'No local identity. Visit Onboarding.')).catch(()=>setStatus('Local vault unavailable'));},[]);return <NavigationShell title="Personal Mirror" boundary="LOCAL SANCTUM"><p>Local identity</p><code>{status}</code><p>Network credentials and verified WORTH are not connected.</p></NavigationShell>;}
