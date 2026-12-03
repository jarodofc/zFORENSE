export function beepProfile(remainingMs){
 const remaining=Math.max(0,Math.min(30000,remainingMs)),p=1-remaining/30000;
 return {interval:Math.round(1050-850*p*p),frequency:Math.round(540+460*p),gain:0.035+0.055*p};
}
export function alarmProfile(){
 return {delay:5000,tones:Array.from({length:20},(_,i)=>({frequency:i%2?790:1050,duration:.21,gain:.17,offset:i*.25}))};
}
export function startApprovalClient(profile,alarm,rejectionUrl){
 const form=document.getElementById('approval-form');if(!form)return;
 const status=document.getElementById('approval-status'),button=form.querySelector('button[type=submit]'),panel=document.getElementById('approval-timer'),shell=document.getElementById('approval-shell'),ring=document.getElementById('approval-ring'),track=document.getElementById('approval-track'),label=document.getElementById('approval-button-label')||button;
 function setUi(value){form.dataset.ui=value;}
 function fit(){if(!shell||!ring||!track)return;const w=Math.max(0,shell.clientWidth-4),h=Math.max(0,shell.clientHeight-4);for(const edge of [ring,track]){edge.setAttribute('width',String(w));edge.setAttribute('height',String(h));}}
 function progress(elapsed,total){const pct=Math.max(0,Math.min(100,100*elapsed/total));if(ring){ring.style.strokeDasharray=pct+' 100';}}
 function reveal(){panel.removeAttribute('hidden');fit();}
 if(typeof ResizeObserver==='function'&&shell){const observer=new ResizeObserver(fit);observer.observe(shell);}else window.addEventListener('resize',fit);
 let mode=form.dataset.mode,busy=false,finished=false,ctx=null,master=null,clock=null,pollTimer=null,nextBeep=0,deadline=0,failures=0;
 const storageKey='zforense-approval-deadline';
 function saveDeadline(value){try{if(value)sessionStorage.setItem(storageKey,String(value));else sessionStorage.removeItem(storageKey);}catch{}}
 function restoreDeadline(){try{const v=Number(sessionStorage.getItem(storageKey));return Number.isFinite(v)&&v>Date.now()-120000&&v<=Date.now()+30000?v:0}catch{return 0}}
 function unlock(){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;if(!ctx){ctx=new Audio();master=ctx.createGain();master.gain.value=1;master.connect(ctx.destination)}if(ctx.state==='suspended')ctx.resume().catch(()=>{});}catch{}}
 function tone(freq,duration,gain,offset=0){if(!ctx||ctx.state!=='running'||!master)return;try{const now=ctx.currentTime+offset,osc=ctx.createOscillator(),env=ctx.createGain();osc.type='sine';osc.frequency.value=freq;env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(gain,now+.014);env.gain.exponentialRampToValueAtTime(.001,now+duration);osc.connect(env);env.connect(master);osc.onended=()=>{osc.disconnect();env.disconnect()};osc.start(now);osc.stop(now+duration+.015);}catch{}}
 function stop(){clearTimeout(pollTimer);clearInterval(clock);clock=null;panel.setAttribute('hidden','');}
 function draw(){if(mode!=='pending'||finished||!deadline)return;const left=Math.max(0,Math.min(30000,deadline-Date.now()));progress(30000-left,30000);panel.dataset.urgent=left<=5000?'true':'false';if(left>0&&performance.now()>=nextBeep&&!document.hidden){const p=profile(left);tone(p.frequency,.10,p.gain);nextBeep=performance.now()+p.interval;}}
 function schedule(ms){clearTimeout(pollTimer);pollTimer=setTimeout(poll,ms)}
 function pending(ms){setUi('pending');panel.dataset.phase='pending';mode='pending';form.dataset.mode=mode;form.action='/__zapproval/poll';label.textContent='VERIFICAR APROVAÇÃO';status.textContent='AGUARDANDO APROVAÇÃO NO TELEGRAM.';if(Number.isFinite(ms)){deadline=Date.now()+Math.max(0,Math.min(30000,ms));saveDeadline(deadline);}else deadline=restoreDeadline();if(deadline){reveal();clearInterval(clock);nextBeep=0;draw();clock=setInterval(draw,50);}schedule(0)}
 function reset(message){setUi('error');stop();saveDeadline(0);deadline=0;mode='request';form.dataset.mode=mode;form.action='/__zapproval/request';label.textContent='SOLICITAR NOVAMENTE';status.textContent=message;}
 function finish(state){finished=true;stop();saveDeadline(0);button.disabled=true;if(state==='approved'){setUi('approved');status.textContent='ACESSO AUTORIZADO.';location.replace('/');return;}setUi('rejected');panel.dataset.phase='rejected';const plan=alarm();reveal();panel.dataset.urgent='true';progress(1,1);label.textContent='ACESSO REPROVADO';status.textContent='ACESSO REPROVADO · REDIRECIONANDO…';if(ctx&&ctx.state==='running'&&!document.hidden){for(const t of plan.tones)tone(t.frequency,t.duration,t.gain,t.offset);}setTimeout(()=>{stop();location.replace(rejectionUrl)},plan.delay);}
 async function post(path){const r=await fetch(path,{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:'',cache:'no-store',signal:AbortSignal.timeout(16000)});return {ok:r.ok,status:r.status,data:await r.json()}}
 async function request(){if(busy||finished)return;busy=true;button.disabled=true;setUi('sending');label.textContent='ENVIANDO…';status.textContent='ENVIANDO SOLICITAÇÃO…';try{const r=await post('/__zapproval/request');if(r.ok&&r.data.state==='pending'){failures=0;pending(Number.isFinite(r.data.remainingMs)?r.data.remainingMs:30000);}else reset(r.status===429?'AGUARDE ANTES DE SOLICITAR NOVAMENTE.':'NÃO FOI POSSÍVEL ENVIAR A SOLICITAÇÃO. TENTE NOVAMENTE.');}catch{reset('NÃO FOI POSSÍVEL CONFIRMAR O ENVIO. TENTE NOVAMENTE.');}finally{busy=false;button.disabled=finished;}}
 async function poll(){if(busy||finished||mode!=='pending')return;busy=true;button.disabled=true;try{const r=await post('/__zapproval/poll');if(!r.ok)throw Error('transport');const d=r.data;failures=0;if(d.state==='approved'||d.state==='rejected'){finish(d.state);return;}if(d.state==='pending'){status.textContent='AGUARDANDO APROVAÇÃO NO TELEGRAM.';schedule(650);return;}if(['expired','blocked','failed'].includes(d.state)){reset(d.state==='blocked'?'ACESSO TEMPORARIAMENTE BLOQUEADO.':'SOLICITAÇÃO EXPIRADA OU INDISPONÍVEL.');return;}throw Error('invalid response');}catch{status.textContent='RECONECTANDO À AUTENTICAÇÃO…';schedule(Math.min(2500,650*2**Math.min(++failures,2)));}finally{busy=false;button.disabled=finished;}}
 form.addEventListener('submit',e=>{e.preventDefault();unlock();if(mode==='pending'){clearTimeout(pollTimer);poll();}else request();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mode==='pending'&&!finished){clearTimeout(pollTimer);draw();poll();}});
 window.addEventListener('pagehide',()=>{stop();if(ctx)ctx.close().catch(()=>{});});
 if(mode==='pending')pending();
}
export const approvalClientScript='('+startApprovalClient.toString()+')('+beepProfile.toString()+','+alarmProfile.toString()+','+JSON.stringify('https://youtu.be/DLzxrzFCyOs?is=viXUltMjMdAY6ieS')+');';
