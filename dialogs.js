(()=>{let queue=Promise.resolve();function show(message,confirm){const task=()=>new Promise(resolve=>{const d=document.createElement('dialog');d.className='tracker-message';const h=document.createElement('h3');h.textContent=confirm?'Please confirm':'Notice';const p=document.createElement('p');p.textContent=String(message);const actions=document.createElement('div');actions.className='tracker-message-actions';let answer=false;function button(label,cls,value){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=()=>{answer=value;d.close()};actions.append(b);return b;}if(confirm)button('Cancel','ghost',false).autofocus=true;button(confirm?'Continue':'OK','primary',true);d.append(h,p,actions);d.addEventListener('close',()=>{d.remove();resolve(answer)},{once:true});document.body.append(d);d.showModal();});const result=queue.then(task);queue=result.catch(()=>{});return result;}window.trackerConfirm=message=>show(message,true);window.trackerNotice=message=>show(message,false);})();


;(()=>{
 const group=document.getElementById('waGroup');if(!group)return;
 const ua=navigator.userAgent||'',android=/Android/i.test(ua),ios=/iPhone|iPod|iPad/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 if((!android&&!ios)||new URLSearchParams(location.search).get('desktop')==='1')return;
 const entries=[['waOpen','waMenu'],['tgOpen','tgMenu']].map(([a,b])=>[document.getElementById(a),document.getElementById(b)]);
 if(entries.some(([a,b])=>!a||!b))return;
 const x=group.querySelector('[data-tg="x"]');if(ios&&x)x.hidden=true;
 function close(){for(const [a,b] of entries){b.hidden=true;a.setAttribute('aria-expanded','false')}}
 for(const [a,b] of entries){
 a.hidden=false;
 a.addEventListener('click',()=>{const was=!b.hidden;close();if(was)return;
 b.hidden=false;a.setAttribute('aria-expanded','true');
 const r=a.getBoundingClientRect(),w=Math.min(235,innerWidth-24);
 b.style.width=w+'px';b.style.left=Math.max(12,Math.min(r.right-w,innerWidth-w-12))+'px';
 b.style.top=Math.max(12,Math.min(r.bottom+8,innerHeight-b.offsetHeight-12))+'px';
 });
 }
 group.classList.add('wa-enabled');
 document.addEventListener('click',e=>{if(!entries.some(([a,b])=>a.contains(e.target)||b.contains(e.target)))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 window.addEventListener('resize',close);window.addEventListener('scroll',close,true);
 function launch(scheme,route,pkg){
  if(android){
   const fallback=new URL(location.href);fallback.hash='launcher-unavailable';
   location.href='intent://'+route+'#Intent;scheme='+scheme+';package='+pkg+';S.browser_fallback_url='+encodeURIComponent(fallback.href)+';end';
  }else location.href=scheme+'://'+route;
 }
 function unavailable(){if(location.hash==='#launcher-unavailable'){
  history.replaceState(history.state,'',location.pathname+location.search);
  window.trackerNotice('The selected app could not be opened by this browser. Open it from your phone home screen.');
 }}
 window.addEventListener('hashchange',unavailable);unavailable();
 group.addEventListener('click',e=>{
 const b=e.target.closest('[data-wa],[data-tg]');if(!b)return;close();
 if(b.dataset.wa){const business=b.dataset.wa==='business';launch(ios&&business?'whatsapp-business':'whatsapp','send',business?'com.whatsapp.w4b':'com.whatsapp');}
 else launch('tg','settings',b.dataset.tg==='x'?'org.thunderdog.challegram':'org.telegram.messenger');
 });
})();
