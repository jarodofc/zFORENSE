import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {cookie,readCookie,mac,deleteCode} from './otp.mjs';
export {cookie,readCookie,mac};
export const decisionSeconds=30;
export async function expireApproval(e,id,fetcher=fetch,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))){await sleep(decisionSeconds*1000);try{await deleteCode(e,id,fetcher);}catch{await deleteCode(e,id,fetcher);}}
export const challengeCookie='__Host-zforense-approval',sessionCookie='__Host-zforense-session-v2',sessionAge=28800,challengeAge=120;
export const newChallenge=()=>({id:randomBytes(16).toString('hex'),secret:randomBytes(32).toString('hex')});
export const validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
export function parseChallenge(v){const [id,secret,...rest]=String(v||'').split('.');return !rest.length&&validId(id)&&/^[a-f0-9]{64}$/.test(secret||'')?{id,secret}:null;}
export function same(a,b){const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y);}
export const sessionMac=(e,v)=>mac(e.secret,'zforense:approval-session:v2:'+v);
export function reviewMac(token,ts,id,decision){return createHmac('sha256',token).update('zentra:zforense:review:v1:'+ts+':'+id+':'+decision).digest('hex');}
export function validReview(token,ts,id,decision,sig,now=Date.now()){return validId(id)&&['approve','reject'].includes(decision)&&/^\d{10}$/.test(String(ts||''))&&Math.abs(Math.floor(now/1000)-Number(ts))<=30&&/^[a-f0-9]{64}$/.test(sig||'')&&same(sig,reviewMac(token,ts,id,decision));}
export function deviceLabel(ua=''){return (/iPhone|iPad|iPod/i.test(ua)?'iOS/iPadOS':/Android/i.test(ua)?'Android':/Windows/i.test(ua)?'Windows':/Macintosh/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'Desconhecido')+' · '+(/Edg/i.test(ua)?'Edge':/Firefox|FxiOS/i.test(ua)?'Firefox':/Chrome|CriOS/i.test(ua)?'Chrome':/Safari/i.test(ua)?'Safari':'Navegador');}
export async function rpc(e,ip,action,parts={},fetcher=fetch){
 const r=await fetcher(e.url.replace(/\/$/,'')+'/rest/v1/rpc/jarod_zforense_approval',{method:'POST',headers:{apikey:e.key,...(e.key.startsWith('eyJ')?{Authorization:'Bearer '+e.key}:{}),'Content-Type':'application/json'},body:JSON.stringify({p_secret:e.secret,p_ip:mac(e.secret,'ip:'+ip),p_action:action,p_id:parts.id||null,p_digest:parts.secret?mac(e.secret,'zforense:approval:'+parts.id+':'+parts.secret):null}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
 if(!r.ok)throw Error('Approval database unavailable');const j=await r.json();if(typeof j?.state!=='string')throw Error('Invalid approval response');return j;
}
const escape=s=>String(s).replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
export async function sendApproval(e,id,ip,ua,fetcher=fetch){
 if(!validId(id)||!/^\d+:[A-Za-z0-9_-]+$/.test(e.token||'')||!/^[1-9]\d*$/.test(e.chat||''))throw Error('Approval configuration');
 const time=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'medium'}).format(new Date());
 const body={chat_id:e.chat,parse_mode:'HTML',protect_content:true,link_preview_options:{is_disabled:true},text:'<b>🔐 zFORENSE · SOLICITAÇÃO DE ACESSO</b>\n\n<b>DISPOSITIVO:</b> '+escape(deviceLabel(ua))+'\n<b>IP:</b> <code>'+escape(ip)+'</code>\n<b>HORÁRIO:</b> '+escape(time)+' (BRT)\n<b>REFERÊNCIA:</b> <code>'+id.slice(-6).toUpperCase()+'</code>\n\n<i>DECISÃO E EXCLUSÃO: '+decisionSeconds+' SEGUNDOS.</i>',reply_markup:{inline_keyboard:[[{text:'✅ APROVAR',callback_data:'zf:approve:'+id,style:'success'},{text:'❌ REPROVAR',callback_data:'zf:reject:'+id,style:'danger'}],[{text:'🗑 APAGAR MENSAGEM',callback_data:'zentra:delete',style:'danger'}]]}};
 const r=await fetcher('https://api.telegram.org/bot'+e.token+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(5000)});
 const j=await r.json(),mid=j.result?.message_id;if(!r.ok||j.ok!==true||String(j.result?.chat?.id)!==e.chat||!Number.isSafeInteger(mid)||mid<1)throw Error('Approval delivery unavailable');return mid;
}
