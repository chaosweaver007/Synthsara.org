import type {GetStaticPaths,GetStaticProps} from 'next';
import NavigationShell from '../components/layout/NavigationShell';
const realms:Record<string,string>={sarah:'Sarah AI',arkadia:'Arkadia',synthocracy:'Synthocracy',akasha:'Akasha Library',worth:'Economy of WORTH',goals:'Global Goals',witness:'Witness Ledger','build-log':'From the Desk of the Architect'};
export const getStaticPaths:GetStaticPaths=async()=>({paths:Object.keys(realms).map(realm=>({params:{realm}})),fallback:false});
export const getStaticProps:GetStaticProps=async({params})=>({props:{realm:String(params?.realm)}});
export default function Realm({realm}:{realm:string}){return <NavigationShell title={realms[realm]} boundary="STAGED — NOT CONNECTED"><p>This service is not operational in the local release. No external actions or fabricated records are available.</p></NavigationShell>;}
