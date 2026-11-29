import {createHmac,randomInt,randomBytes} from 'node:crypto';
export const otpCookie='__Host-zotp-challenge';
export const sessionCookie='__Host-zotp-session';
export const challengeAge=300,sessionAge=8*3600;
export const mac=(key,input)=>createHmac('sha256',key).update(input).digest('hex');
export function newChallenge(){return randomBytes(32).toString('hex');}
export function newCode(){return String(randomInt(0,1000000)).padStart(6,'0');}
export function hashes(key,scope,challenge,code){return {challenge:mac(key,'challenge:'+scope+':'+challenge),digest:mac(key,'otp:'+scope+':'+challenge+':'+code)};}
export function cookie(name,value,age){return name+'='+value+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Strict';}
export function readCookie(req,name){return (req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'';}
export async function otpRpc(e,ip,action,challenge,code,fetcher=fetch){
 const h=hashes(e.secret,e.scope,challenge,code);
 const r=await fetcher(e.url+'/rest/v1/rpc/jarod_otp',{method:'POST',headers:{apikey:e.key,...(e.key.startsWith('eyJ')?{Authorization:'Bearer '+e.key}:{}),'Content-Type':'application/json'},body:JSON.stringify({p_secret:e.secret,p_scope:e.scope,p_ip:mac(e.secret,'ip:'+ip),p_action:action,p_challenge:h.challenge,p_digest:h.digest}),cache:'no-store',signal:AbortSignal.timeout(5000),redirect:'error'});
 if(!r.ok)throw Error('OTP database unavailable');
 const x=await r.json();if(typeof x?.ok!=='boolean')throw Error('Invalid OTP response');return x;
}
const emojiCache=new Map();
async function customIcons(token,fetcher){
 if(emojiCache.has(token))return emojiCache.get(token);
 const icons=new Map();
 for(const name of ['LogoIconMa','TgAndroidIcons']){
  try{const r=await fetcher('https://api.telegram.org/bot'+token+'/getStickerSet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name}),signal:AbortSignal.timeout(2500),redirect:'error'});const j=await r.json();if(j.ok)for(const s of j.result.stickers||[]){if(/^\d+$/.test(s.custom_emoji_id||'')&&s.emoji&&!icons.has(s.emoji.replace(/\uFE0F/g,'')))icons.set(s.emoji.replace(/\uFE0F/g,''),s.custom_emoji_id);}}catch{}
 }
 if(icons.size)emojiCache.set(token,icons);return icons;
}
export async function sendCode(e,code,fetcher=fetch){
 if(!/^\d{6}$/.test(code)||!/^\d+:[A-Za-z0-9_-]+$/.test(e.token||'')||!/^\d+$/.test(e.chat||''))throw Error('OTP configuration');
 const names={zforense:'zFORENSE',zcrlv:'zCRLV',zfinance:'zFINANCE'};
 if(!names[e.scope])throw Error('Unknown scope');
 const icons=await customIcons(e.token,fetcher);
 const send=async(custom)=>{
 const icon=x=>{const id=custom&&icons.get(x.replace(/\uFE0F/g,''));return id?'<tg-emoji emoji-id="'+id+'">'+x+'</tg-emoji>':x;};
 const body={chat_id:e.chat,parse_mode:'HTML',text:icon('🛡️')+' <b>JAROD.SYSTEM</b>\n<i>Zentra Manager · '+names[e.scope]+'</i>\n\n'+icon('🔐')+' <b>AUTENTICAÇÃO SEGURA</b>\n\n<code>'+code+'</code>\n\n'+icon('⏱️')+' <b>Validade:</b> 5 minutos · uso único\n\n<blockquote>'+icon('🔒')+' Não compartilhe o código. Se não solicitou, ignore.</blockquote>',protect_content:true,reply_markup:{inline_keyboard:[[{text:'📋 Copiar código',copy_text:{text:code}}]]}};
 const r=await fetcher('https://api.telegram.org/bot'+e.token+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(8000)});return {status:r.status,data:await r.json()};
 };
 let r=await send(icons.size>0);if(!r.data.ok&&r.status===400&&icons.size)r=await send(false);
 if(!r.data.ok)throw Error('OTP delivery unavailable');
}
