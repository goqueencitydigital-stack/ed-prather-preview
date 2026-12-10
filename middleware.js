// Stage at the PUBLIC site root, with @vercel/edge installed. Read only.
import {next} from '@vercel/edge';
import routes from './cms-routes.json';
const pages=new Set(routes);
export default async function middleware(req){
  const u=new URL(req.url);
  if(!['GET','HEAD'].includes(req.method)||!pages.has(u.pathname))return next();
  try{
    const r=await fetch('https://ed-prather-form-api.vercel.app/api/workspace?page='+encodeURIComponent(u.pathname),{signal:AbortSignal.timeout(3500),redirect:'error'});
    if(r.status!==200||!r.headers.get('content-type')?.includes('text/html'))return next();
    const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'SAMEORIGIN','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
    if(u.hostname!=='www.edprather.com'||u.searchParams.has('area')||u.searchParams.has('agent')||u.pathname.startsWith('/thank-you/'))headers['X-Robots-Tag']='noindex, follow';
    return new Response(req.method==='HEAD'?null:r.body,{status:u.pathname==='/404.html'?404:200,headers});
  }catch{return next()}
}
export const config={matcher:['/','/404.html','/((?!assets/|client/|api/|.*\\.).*)']};
