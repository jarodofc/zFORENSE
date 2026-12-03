import {rpc} from '../lib/approval.mjs';
async function retry(fn){let error;for(let i=0;i<3;i++){try{return await fn()}catch(e){error=e;if(i<2)await new Promise(r=>setTimeout(r,350*(i+1)))}}throw error;}
async function main(){
 if(process.env.VERCEL_ENV!=='production'){console.log('Approval production preflight skipped outside production');return;}
 const e={secret:process.env.Z_GATE_SECRET,key:process.env.Z_GATE_API_KEY,url:process.env.Z_GATE_URL,scope:process.env.Z_GATE_SCOPE,token:process.env.Z_OTP_BOT_TOKEN,chat:process.env.Z_OTP_CHAT_ID};
 if(process.env.Z_APPROVAL_ENABLED!=='true'||!e.secret||!e.key||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(e.url||'')||e.scope!=='zforense'||!/^\d+:[A-Za-z0-9_-]+$/.test(e.token||'')||!/^[1-9]\d*$/.test(e.chat||''))throw Error('Approval configuration incomplete');
 if((await retry(()=>rpc(e,'approval-production-preflight','health'))).state!=='ready')throw Error('Approval RPC unavailable');
 async function telegram(method,body){const r=await fetch('https://api.telegram.org/bot'+e.token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(10000)});const j=await r.json();if(!r.ok||!j.ok)throw Error('Telegram unavailable');return j.result;}
 const [bot,chat,hook]=await Promise.all([retry(()=>telegram('getMe',{})),retry(()=>telegram('getChat',{chat_id:e.chat})),retry(()=>telegram('getWebhookInfo',{}))]);if(bot.username?.toLowerCase()!=='mywebsrobot'||chat.type!=='private'||String(chat.id)!==e.chat)throw Error('Wrong bot or chat');
 if(!['https://manager-telegram.vercel.app/api/telegram-callback','https://manager.jarod.com.br/api/telegram-callback'].includes(hook.url)||!hook.allowed_updates?.includes('callback_query'))throw Error('Manager webhook not ready');
 console.log('Approval database and Telegram identity verified; actual callback still requires E2E validation.');
}
main().catch(()=>{console.error('Approval preflight failed. Production deployment stopped.');process.exitCode=1;});
