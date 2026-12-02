import {useEffect,useRef,useState} from 'react';
import NavigationShell from '../components/layout/NavigationShell';
import {loadDraft,saveDraft} from '../lib/storage/local-vault';
export default function Chamber(){
 const [body,setBody]=useState(''),[ready,setReady]=useState(false),[status,setStatus]=useState('Loading local draft');
 const queue=useRef<Promise<unknown>>(Promise.resolve());
 useEffect(()=>{let active=true;loadDraft().then(d=>{if(active){setBody(d?.body??'');setReady(true);setStatus(d?'Restored local draft':'Ready');}}).catch(()=>{if(active)setStatus('Local storage unavailable');});return()=>{active=false;};},[]);
 function edit(value:string){setBody(value);setStatus('Saving locally…');queue.current=queue.current.catch(()=>{}).then(()=>saveDraft(value)).then(()=>setStatus('Saved locally'),()=>setStatus('Save failed — export your draft'));}
 function exportFile(json:boolean){const blob=new Blob([json?JSON.stringify({body},null,2):body],{type:json?'application/json':'text/markdown'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=json?'synthsara-draft.json':'synthsara-draft.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <NavigationShell title="Manifestation Chamber" boundary="LOCAL SANCTUM"><p>Private drafting. Draft content is saved in this browser, not sent to a service. Browser storage can be cleared; export important work.</p><textarea aria-label="Private draft" disabled={!ready} value={body} onChange={e=>edit(e.target.value)}/><p role="status">{status}</p><button disabled={!ready} onClick={()=>exportFile(false)}>Export Markdown</button><button disabled={!ready} onClick={()=>exportFile(true)}>Export JSON</button></NavigationShell>;
}
