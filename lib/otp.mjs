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
const names={zforense:'zFORENSE',zcrlv:'zCRLV',zfinance:'zFINANCE'};
export async function sendCode(e,code,fetcher=fetch){
 if(!/^\d{6}$/.test(code)||!/^\d+:[A-Za-z0-9_-]+$/.test(e.token||'')||!/^[1-9]\d*$/.test(e.chat||'')||!Object.hasOwn(names,e.scope))throw Error('OTP configuration');
 const body={chat_id:e.chat,parse_mode:'HTML',text:'<b>🔐 Código OTP</b>\nProjeto: '+names[e.scope]+'\n\nUse o botão abaixo para copiar seu código.\n\n<i>Exclusão automática em 15 segundos.</i>',protect_content:true,link_preview_options:{is_disabled:true},reply_markup:{inline_keyboard:[[{text:'📋 Copiar código',copy_text:{text:code},style:'primary'}],[{text:'🗑 Excluir mensagem',callback_data:'zentra:delete',style:'danger'}]]}};
 const r=await fetcher('https://api.telegram.org/bot'+e.token+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(5000)});
 const j=await r.json(),id=j.result?.message_id;
 if(!r.ok||j.ok!==true||String(j.result?.chat?.id)!==e.chat||!Number.isSafeInteger(id)||id<1)throw Error('OTP delivery unavailable');
 return id;
}
export async function deleteCode(e,id,fetcher=fetch){
 if(!Number.isSafeInteger(id)||id<1||!/^\d+:[A-Za-z0-9_-]+$/.test(e.token||'')||!/^[1-9]\d*$/.test(e.chat||''))throw Error('OTP deletion configuration');
 const r=await fetcher('https://api.telegram.org/bot'+e.token+'/deleteMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:e.chat,message_id:id}),redirect:'error',signal:AbortSignal.timeout(4000)});
 const j=await r.json();if(!(r.ok&&j.ok===true)&&!(r.status===400&&j.description==='Bad Request: message to delete not found'))throw Error('OTP deletion unavailable');
}
export async function expireCode(e,id,fetcher=fetch,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 await sleep(15000);try{await deleteCode(e,id,fetcher);}catch{await deleteCode(e,id,fetcher);}
}
