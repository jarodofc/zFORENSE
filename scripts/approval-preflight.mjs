import {rpc} from '../lib/approval.mjs';
async function main(){
 if(process.env.VERCEL_ENV!=='production'){console.log('Approval production preflight skipped outside production');return;}
 const e={secret:process.env.Z_GATE_SECRET,key:process.env.Z_GATE_API_KEY,url:process.env.Z_GATE_URL,scope:process.env.Z_GATE_SCOPE,token:process.env.Z_OTP_BOT_TOKEN,chat:process.env.Z_OTP_CHAT_ID};
 if(process.env.Z_APPROVAL_ENABLED!=='true'||!e.secret||!e.key||!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(e.url||'')||e.scope!=='zforense'||!/^\d+:[A-Za-z0-9_-]+$/.test(e.token||'')||!/^[1-9]\d*$/.test(e.chat||''))throw Error('Approval configuration incomplete');
 if((await rpc(e,'approval-production-preflight','health')).state!=='ready')throw Error('Approval RPC unavailable');
 async function telegram(method,body){const r=await fetch('https://api.telegram.org/bot'+e.token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(10000)});const j=await r.json();if(!r.ok||!j.ok)throw Error('Telegram unavailable');return j.result;}
 const bot=await telegram('getMe',{}),chat=await telegram('getChat',{chat_id:e.chat});if(bot.username?.toLowerCase()!=='mywebsrobot'||chat.type!=='private'||String(chat.id)!==e.chat)throw Error('Wrong bot or chat');
 console.log('Approval database and Telegram identity verified; actual callback still requires E2E validation.');
}
main().catch(()=>{console.error('Approval preflight failed. Production deployment stopped.');process.exitCode=1;});
