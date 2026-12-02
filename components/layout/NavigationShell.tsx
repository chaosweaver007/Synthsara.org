import Link from 'next/link';
import Head from 'next/head';
import type {ReactNode} from 'react';
export const routes=[['/','Public portal'],['/onboarding','Onboarding'],['/mirror','Personal Mirror'],['/chamber','Manifestation Chamber'],['/vault','Vault'],['/sarah','Sarah'],['/threshold','Threshold'],['/arkadia','Arkadia'],['/synthocracy','Synthocracy'],['/akasha','Akasha'],['/worth','WORTH'],['/goals','Global Goals'],['/witness','Witness'],['/build-log','Build Log']];
export default function NavigationShell({title,boundary,children}:{title:string;boundary:string;children:ReactNode}){
 return <div className="sanctum"><Head><title>{title} | Synthsara</title></Head><header><Link href="/">◆ SYNTHSARA</Link><nav aria-label="Application">{routes.map(([href,label])=><Link key={href} href={href} prefetch={false}>{label}</Link>)}</nav></header><main><p className="boundary">{boundary}</p><h1>{title}</h1>{children}</main><style jsx global>{`
 .sanctum{min-height:100vh;background:#09111e;color:#eef4ff;font-family:system-ui,sans-serif;padding:24px;box-sizing:border-box}.sanctum a{color:#d2b9ff}.sanctum nav{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0}.sanctum main{max-width:960px;margin:40px auto}.sanctum .boundary{color:#d2b9ff;font-size:12px;letter-spacing:2px}.sanctum textarea{width:100%;min-height:50vh;background:#111c30;color:#fff;border:1px solid #536078;border-radius:12px;padding:16px;box-sizing:border-box;font:16px monospace}.sanctum button{padding:10px 16px;margin:6px;background:#563a8a;color:white;border:1px solid #a78bfa;border-radius:8px}.sanctum button:disabled{opacity:.5}.sanctum code{overflow-wrap:anywhere}
 `}</style></div>;
}
