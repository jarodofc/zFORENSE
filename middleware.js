import {next,ipAddress,waitUntil} from '@vercel/functions';
import {randomBytes,createHmac} from 'node:crypto';
import {deviceLabel} from './lib/approval.mjs';
import {approvalClientScript} from './lib/approval-client.mjs';
import {renderApprovalPage} from './lib/approval-view.mjs';
import {mac,challengeCookie,sessionCookie,sessionAge,challengeAge,newChallenge,parseChallenge,cookie,readCookie,rpc,sendApproval,expireApproval,validReview,same,sessionMac} from './lib/approval.mjs';

async function mirrorLogin(id,ip,ua){
 const secret=process.env.ZENTRA_WA_ISSUE_SECRET;
 if(process.env.WA_LOGIN_APPROVALS_ENABLED!=='true'||typeof secret!=='string'||secret.length<32)return false;
 const payload=JSON.stringify({project:'zf',id,time:Math.floor(Date.now()/1000),device:deviceLabel(ua),ip});
 const sig='sha256='+createHmac('sha256',secret).update('wa-origin-issue:v1\n'+payload).digest('hex');
 try{const r=await fetch('https://manager-telegram.vercel.app/api/whatsapp-login-issue',{method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),headers:{'Content-Type':'application/json','X-Zentra-Signature':sig},body:payload});return r.ok&&(await r.json()).ok===true;}catch{return false;}
}

export const config={runtime:'nodejs'};
const env=()=>({secret:process.env.Z_GATE_SECRET,key:process.env.Z_GATE_API_KEY,url:process.env.Z_GATE_URL,scope:process.env.Z_GATE_SCOPE,token:process.env.Z_OTP_BOT_TOKEN,chat:process.env.Z_OTP_CHAT_ID});
const headers={'Cache-Control':'no-store','Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
function page(message='',status=401,retry=0,mode='request',setCookie=''){
 return new Response(renderApprovalPage(message,status,mode),{status,headers:{...headers,...(retry?{'Retry-After':String(retry)}:{}),...(setCookie?{'Set-Cookie':setCookie}:{})}});
}


const json=(state,status=200,extra={})=>new Response(JSON.stringify({state}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...extra}});
const rejectionUrl='https://youtu.be/DLzxrzFCyOs?is=viXUltMjMdAY6ieS';
const script=approvalClientScript;
export default async function middleware(req){
 const e=env(),u=new URL(req.url),ip=ipAddress(req);
 if(process.env.Z_APPROVAL_ENABLED!=='true'||!e.secret||!e.key||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(e.url||'')||e.scope!=='zforense'||!/^\d+:[A-Za-z0-9_-]+$/.test(e.token||'')||!/^[1-9]\d*$/.test(e.chat||''))return page('Autenticação temporariamente indisponível.',503);
 try{
  if(u.pathname==='/__zapproval/review'){
   if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return json('invalid',405);
   if(Number(req.headers.get('content-length')||0)>512)return json('invalid',400);
   const raw=await req.text();if(raw.length>512)return json('invalid',400);
   const {id,decision,ts}=JSON.parse(raw);
   if(!validReview(e.token,ts,id,decision,req.headers.get('x-zentra-review')))return json('forbidden',403);
   const r=await rpc(e,'zentra-review',decision,{id});return json(r.state,['approved','rejected'].includes(r.state)?200:409);
  }
  if(!ip)return page('Autenticação temporariamente indisponível.',503);
  if(u.pathname==='/__zapproval/poll.js'&&req.method==='GET')return new Response(script,{headers:{'Content-Type':'application/javascript','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  const [exp,nonce,sig,...extra]=readCookie(req,sessionCookie).split('.');
  const valid=!extra.length&&/^\d{10}$/.test(exp||'')&&Number(exp)>Math.floor(Date.now()/1000)&&/^[a-f0-9]{32}$/.test(nonce||'')&&same(sig,sessionMac(e,exp+'.'+nonce));
  const parts=parseChallenge(readCookie(req,challengeCookie));
  if(u.pathname.startsWith('/__zapproval/')){
   if(req.method!=='POST'||req.headers.get('origin')!==u.origin||!['same-origin',null].includes(req.headers.get('sec-fetch-site')))return page('Solicitação inválida.',403);
   if(!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('content-length')||0)>1024)return page('Solicitação inválida.',400);
   if((await req.text()).length>1024)return page('Solicitação inválida.',400);
   if(u.pathname==='/__zapproval/request'){
    const wantsJson=req.headers.get('accept')==='application/json',c=newChallenge(),r=await rpc(e,ip,'issue',c);
    if(r.state!=='pending')return wantsJson?json(r.state,429,{'Retry-After':String(r.retry||15)}):page('Aguarde antes de solicitar novamente.',429,r.retry||15);
    try{const mid=await sendApproval(e,c.id,ip,req.headers.get('user-agent')||'');waitUntil(expireApproval(e,mid).catch(()=>console.warn('Approval message cleanup failed')));const delivered=await rpc(e,ip,'delivered',c);if(delivered.state!=='delivered')throw Error('Approval delivery state unavailable');waitUntil(mirrorLogin(c.id,ip,req.headers.get('user-agent')||''));}
    catch{await rpc(e,ip,'failed',c).catch(()=>{});return wantsJson?json('unavailable',503):page('Não foi possível enviar a solicitação. Tente novamente.',503);}
    if(wantsJson)return new Response(JSON.stringify({state:'pending',remainingMs:30000}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':cookie(challengeCookie,c.id+'.'+c.secret,challengeAge)}});
    return new Response(null,{status:303,headers:{Location:'/', 'Cache-Control':'no-store','Set-Cookie':cookie(challengeCookie,c.id+'.'+c.secret,challengeAge)}});
   }
   if(u.pathname==='/__zapproval/poll'){
    const wantsJson=req.headers.get('accept')==='application/json',r=parts?await rpc(e,ip,'poll',parts):{state:'expired'};
    if(r.state==='approved'){
     const val=(Math.floor(Date.now()/1000)+sessionAge)+'.'+randomBytes(16).toString('hex');
     const h=new Headers({'Cache-Control':'no-store','Content-Type':'application/json'});h.append('Set-Cookie',cookie(sessionCookie,val+'.'+sessionMac(e,val),sessionAge));h.append('Set-Cookie',cookie(challengeCookie,'',0));
     if(wantsJson)return new Response(JSON.stringify({state:'approved'}),{headers:h});h.set('Location','/');return new Response(null,{status:303,headers:h});
    }
    if(r.state==='rejected'){
     const cleared=cookie(challengeCookie,'',0);
     if(wantsJson)return json('rejected',200,{'Set-Cookie':cleared});
     return new Response(null,{status:303,headers:{Location:rejectionUrl,'Cache-Control':'no-store','Set-Cookie':cleared}});
    }
    if(wantsJson)return json(r.state);
    return page(r.state==='pending'?'AGUARDANDO APROVAÇÃO NO TELEGRAM.':r.state==='rejected'?'ACESSO REPROVADO.':'SOLICITAÇÃO EXPIRADA OU INDISPONÍVEL.',r.state==='pending'?200:401,0,r.state==='pending'?'pending':'request');
   }
   return page('Solicitação inválida.',404);
  }
  if(!valid)return page(parts?'AGUARDANDO APROVAÇÃO NO TELEGRAM.':'SOLICITE ACESSO PELO TELEGRAM.',401,0,parts?'pending':'request');
  const r=await rpc(e,ip,'health');if(r.state!=='ready')return page('Acesso temporariamente bloqueado.',429,60);
  return next();
 }catch{console.warn('zFORENSE approval backend temporarily unavailable');if(['/__zapproval/poll','/__zapproval/request'].includes(u.pathname)&&req.headers.get('accept')==='application/json')return json('unavailable',503);return page('Autenticação indisponível. Tente novamente.',503);}
}
