import {readLocal,addLocal} from '../storage/local-vault';
export type LocalIdentity={did:string;publicKey:CryptoKey;privateKey:CryptoKey;createdAt:string};
export const loadIdentity=()=>readLocal<LocalIdentity>('identity_sanctum','identity');
export async function createIdentity():Promise<LocalIdentity>{
 const existing=await loadIdentity();if(existing)return existing;
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
 const publicBytes=await crypto.subtle.exportKey('spki',pair.publicKey);
 const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',publicBytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const identity={did:'did:synth:'+fingerprint,...pair,createdAt:new Date().toISOString()};
 try{await addLocal('identity_sanctum','identity',identity);return identity;}
 catch(e){const winner=await loadIdentity();if(winner)return winner;throw e;}
}
