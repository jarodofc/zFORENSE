import {next,ipAddress,waitUntil} from '@vercel/functions';
import {randomBytes} from 'node:crypto';
import {approvalClientScript} from './lib/approval-client.mjs';
import {mac,challengeCookie,sessionCookie,sessionAge,challengeAge,newChallenge,parseChallenge,cookie,readCookie,rpc,sendApproval,expireApproval,validReview,same,sessionMac} from './lib/approval.mjs';
export const config={runtime:'nodejs'};
const env=()=>({secret:process.env.Z_GATE_SECRET,key:process.env.Z_GATE_API_KEY,url:process.env.Z_GATE_URL,scope:process.env.Z_GATE_SCOPE,token:process.env.Z_OTP_BOT_TOKEN,chat:process.env.Z_OTP_CHAT_ID});
const headers={'Cache-Control':'no-store','Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
function page(message='',status=401,retry=0,mode='request',setCookie=''){
 const safe=String(message).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const markup="<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><title>zFORENSE · Acesso seguro</title><style>\n:root{color-scheme:dark;--bg:#080A0E;--surface:#13171Cd4;--ink:#F7F8FA;--muted:#B8C0CA;--accent:#F03C55;--button:#080A0E;--line:#333941;--glow:#bc154744;font:16px system-ui,sans-serif}\n@media(prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#080A0E;--surface:#13171Cd4;--ink:#F7F8FA;--muted:#B8C0CA;--accent:#F03C55;--button:#080A0E;--line:#333941;--glow:#bc154744}}\n*{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;min-height:100dvh;padding:24px;background:radial-gradient(ellipse at 90% 0,var(--glow),transparent 55%),radial-gradient(ellipse at 0 85%,var(--glow),transparent 55%),var(--bg);color:var(--ink)}\nmain{width:min(100%,420px);position:relative;animation:enter .48s cubic-bezier(.2,.8,.2,1) both}.brand-lockup{display:flex;align-items:center;gap:12px;margin:0 0 22px}.mark{display:grid;place-items:center;width:48px;height:48px;background:var(--accent);color:var(--button);border-radius:16px;box-shadow:0 8px 24px #f03c5538}.brand-lockup h1{font-size:23px;letter-spacing:-1px;margin:0}.brand-lockup small{color:var(--muted)}\nsection{background:var(--surface);border:1px solid var(--line);border-radius:28px;overflow:hidden;backdrop-filter:blur(22px);box-shadow:0 12px 40px #080a0e60}.banner{background:linear-gradient(125deg,#78102f,#bc1547,#d82c50);color:#F7F8FA;padding:24px;position:relative;overflow:hidden;isolation:isolate}.banner:after,.banner:before{content:\"\";position:absolute;z-index:-1;border:1px solid #ffffff30;width:180px;height:180px;border-radius:50%;right:-40px;top:-75px;animation:drift 8s ease-in-out infinite alternate}.banner:before{right:55px;top:48px;animation-delay:-3s}.eyebrow{font-size:11px;font-weight:700;letter-spacing:.14em;color:#F7B2C0;text-transform:uppercase}.banner h2{font-size:25px;letter-spacing:-.8px;margin:10px 0 5px}.banner p{margin:0;color:#F7B2C0;font-size:14px}\nform{padding:24px}label{display:block;font-size:14px;font-weight:650}input,button{font:inherit;min-height:54px;width:100%;border:1px solid var(--line);border-radius:16px;padding:12px 16px;transition:box-shadow .2s,transform .2s}input{margin:10px 0 16px;background:var(--bg);color:var(--ink);font-size:22px;letter-spacing:.38em;text-align:center}button{display:flex;align-items:center;justify-content:center;gap:8px;background:var(--accent);color:var(--button);font-weight:650;cursor:pointer;box-shadow:0 5px 15px #f03c5528}button:active{transform:scale(.97)}input:focus-visible,button:focus-visible{outline:3px solid var(--accent);outline-offset:3px}button:disabled,input:disabled{opacity:.55;cursor:not-allowed}.message{color:var(--muted);font-size:14px;line-height:1.5;margin:0 0 18px}.message.error{color:var(--ink);border:1px solid var(--line);background:var(--glow);padding:12px;border-radius:14px}.foot{display:flex;align-items:center;justify-content:center;gap:6px;color:var(--muted);font-size:12px;margin:20px 0 0}.foot svg{color:var(--accent)}@keyframes enter{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes drift{to{transform:translate(-16px,18px) scale(1.12)}}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}\n\n/* JAROD.SYSTEM · Crimson Frost */\nbody{font-family:Inter,system-ui,sans-serif;isolation:isolate}body:before{content:\"\";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at 15% 20%,#bc154746,transparent 45%),radial-gradient(ellipse at 85% 65%,#78102f40,transparent 50%),radial-gradient(ellipse at 30% 95%,#f03c5521,transparent 45%);filter:blur(25px);animation:crimson-ambient 13s ease-in-out infinite alternate}section{background:linear-gradient(145deg,#24232cb8,#13171ccd);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}input:focus-visible,button:focus-visible{outline-color:#FF85A0}.foot svg{color:#FF85A0}@keyframes crimson-ambient{from{transform:translate(-2%,0) scale(1)}to{transform:translate(3%,2%) scale(1.12)}}@media(prefers-reduced-motion:reduce){body:before{animation:none}}@media(prefers-reduced-transparency:reduce){section{background:#13171C}}\n.timer{margin:0 0 18px;text-align:center}.timer[hidden]{display:none}.timer strong{display:block;font:700 48px/1.2 system-ui;font-variant-numeric:tabular-nums;color:#FF85A0}.timer progress{width:100%;height:7px;accent-color:#F03C55}.timer[data-urgent=true] strong{color:#F03C55}.sound{margin-top:10px;min-height:36px;background:transparent;color:var(--muted);border-color:var(--line);box-shadow:none;font-size:12px}</style></head><body><main><div class=\"brand-lockup\"><div class=\"mark\"><svg viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5 M8 12l3 3 5-6\"/></svg></div><div><h1>zFORENSE</h1><small>LÚMEN · JAROD.SYSTEM</small></div></div><section><div class=\"banner\"><span class=\"eyebrow\">Área privada</span><h2>Acesse seu painel</h2><p>Central de ferramentas forenses.</p></div>__FORM__</section><p class=\"foot\"><svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2\"/><path d=\"M8 11V7a4 4 0 0 1 8 0v4\"/></svg> Sessão protegida · zFORENSE</p></main></body></html>".replace('__FORM__',()=>'<form id="approval-form" data-mode="'+(mode==='pending'?'pending':'request')+'" method="post" action="/__zapproval/'+(mode==='pending'?'poll':'request')+'"><p class="message" id="approval-status" role="status" aria-live="polite">__MESSAGE__</p><div class="timer" id="approval-timer" hidden><strong id="approval-count" aria-label="Segundos restantes">30</strong><progress id="approval-progress" max="30000" value="0" aria-label="Tempo decorrido"></progress></div><button type="submit">'+(mode==='pending'?'VERIFICAR APROVAÇÃO':'SOLICITAR ACESSO')+'</button><button type="button" class="sound" id="approval-sound" aria-pressed="false">SILENCIAR SOM</button></form><script src="/__zapproval/poll.js" defer></script>').replace('__CLASS__',status===429||status>=500?'error':'').replace('__MESSAGE__',()=>safe).replaceAll('__DISABLED__','');
 return new Response(markup,{status,headers:{...headers,...(retry?{'Retry-After':String(retry)}:{}),...(setCookie?{'Set-Cookie':setCookie}:{})}});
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
    try{const mid=await sendApproval(e,c.id,ip,req.headers.get('user-agent')||'');waitUntil(expireApproval(e,mid).catch(()=>console.warn('Approval message cleanup failed')));const delivered=await rpc(e,ip,'delivered',c);if(delivered.state!=='delivered')throw Error('Approval delivery state unavailable');}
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
