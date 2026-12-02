const DB='synthsara-sanctum-v1';
type Store='identity_sanctum'|'manifestation_drafts';
function open():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open(DB,1);
  r.onupgradeneeded=()=>{for(const s of ['identity_sanctum','manifestation_drafts'])if(!r.result.objectStoreNames.contains(s))r.result.createObjectStore(s);};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Vault upgrade blocked'));
 });
}
async function operation<T>(store:Store,mode:IDBTransactionMode,fn:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await open();
 try{return await new Promise<T>((resolve,reject)=>{
  const tx=db.transaction(store,mode);const r=fn(tx.objectStore(store));
  // A request can succeed and its transaction still abort. Only commit resolves.
  tx.oncomplete=()=>resolve(r.result);tx.onabort=()=>reject(tx.error??r.error??Error('Vault transaction aborted'));tx.onerror=()=>reject(tx.error??r.error);
 });}finally{db.close();}
}
export const readLocal=<T>(store:Store,key:string)=>operation<T|undefined>(store,'readonly',s=>s.get(key));
export const writeLocal=(store:Store,key:string,value:unknown)=>operation(store,'readwrite',s=>s.put(value,key));
export const addLocal=(store:Store,key:string,value:unknown)=>operation(store,'readwrite',s=>s.add(value,key));
export type Draft={body:string;updatedAt:string};
export const loadDraft=()=>readLocal<Draft>('manifestation_drafts','active');
export const saveDraft=(body:string)=>writeLocal('manifestation_drafts','active',{body,updatedAt:new Date().toISOString()});
