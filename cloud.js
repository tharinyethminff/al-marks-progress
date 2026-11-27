(()=>{
const e=id=>document.getElementById(id), cfg=window.PUBLIC_CONFIG||{};
const db=supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);let uid, queue=Promise.resolve();
const check=r=>{if(r.error)throw Error(r.error.message);return r.data;};
const status=t=>e('authStatus').textContent=t;
async function run(fn){try{status('');await fn();}catch(err){status(err.message);}}
function cleanName(v){return typeof v==='string'?v.trim().slice(0,80):'';}
async function ensureName(user){const name=cleanName(user.user_metadata?.display_name);if(name)return name;const dialog=e('nameSetup');return new Promise(resolve=>{dialog.addEventListener('cancel',ev=>ev.preventDefault());e('nameLogout').onclick=()=>e('logoutAccount').click();e('nameSetupForm').onsubmit=async ev=>{ev.preventDefault();const name=cleanName(e('existingName').value),button=ev.currentTarget.querySelector('[type=submit]');if(!name){e('nameError').textContent='Enter a display name.';return;}button.disabled=true;try{check(await db.auth.updateUser({data:{display_name:name}}));dialog.close();resolve(name);}catch(err){e('nameError').textContent=err.message;}finally{button.disabled=false;}};dialog.showModal();});}
async function start(){const {data:{user}}=await db.auth.getUser();if(!user)return;if(!user.email_confirmed_at){await db.auth.signOut();status("Please confirm your email before signing in.");return;}if(new URLSearchParams(location.search).has('student'))history.replaceState(null,'',location.pathname+location.hash);uid=user.id;window.trackerUser=uid;e('authPanel').hidden=true;e('studentName').textContent=await ensureName(user);for(const src of ['app.js','report.js','countdown.js','class-links.js','papers.js','notifications.js'])await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src+'?v=27';s.onload=resolve;s.onerror=reject;document.body.append(s);});startRealtime();}
let registering=false,busy=false,verificationEmail='';
const verification=e('verifyDialog');
function showVerification(email){verificationEmail=email;e('verifyEmail').textContent=email;e('verifyStatus').textContent='';verification.showModal();}
function backToLogin(){if(verification.open)verification.close();if(registering)e('registerAccount').click();}
e('verifyBack').onclick=backToLogin;
verification.addEventListener('cancel',ev=>{ev.preventDefault();backToLogin();});
e('verifyResend').onclick=async()=>{const button=e('verifyResend');button.disabled=true;try{check(await db.auth.resend({type:'signup',email:verificationEmail,options:{emailRedirectTo:location.origin+location.pathname}}));e('verifyStatus').textContent='If eligible, a new verification email has been requested.';}catch(err){e('verifyStatus').textContent=err.message;}finally{button.disabled=false;}};

e('registerAccount').onclick=()=>{if(busy)return;registering=!registering;e('nameField').hidden=!registering;e('authName').disabled=!registering;e('authName').required=registering;e('authTitle').textContent=registering?'Create your account':'Welcome back';e('authSubtitle').textContent=registering?'Start tracking your academic progress.':'Sign in to your academic dashboard.';e('authSubmit').textContent=registering?'Create account':'Sign in';e('authPrompt').textContent=registering?'Already registered?':'New here?';e('registerAccount').textContent=registering?'Sign in':'Create account';e('authPassword').autocomplete=registering?'new-password':'current-password';status('');};
e('togglePassword').onclick=()=>{const p=e('authPassword'),show=p.type==='password';p.type=show?'text':'password';e('togglePassword').textContent=show?'Hide':'Show';e('togglePassword').setAttribute('aria-pressed',String(show));};
e('authForm').onsubmit=async ev=>{ev.preventDefault();if(busy)return;busy=true;e('authSubmit').disabled=true;e('registerAccount').disabled=true;await run(async()=>{const credentials={email:e('authEmail').value.trim(),password:e('authPassword').value};if(registering){const name=cleanName(e('authName').value);if(!name)throw Error('Enter a display name.');const d=check(await db.auth.signUp({...credentials,options:{data:{display_name:name},emailRedirectTo:location.origin+location.pathname}}));e('authPassword').value='';if(d.session)location.replace(location.pathname);else showVerification(credentials.email);}else{check(await db.auth.signInWithPassword(credentials));location.replace(location.pathname);}});busy=false;e('authSubmit').disabled=false;e('registerAccount').disabled=false;};
e('logoutAccount').onclick=async()=>{try{check(await db.auth.signOut());location.replace(location.pathname);}catch(err){alert(err.message);}};
db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&uid){e('mainShell').hidden=true;location.replace(location.pathname);}});

// Subscribe only to the signed-in user's marks. Re-read through existing RLS.
function startRealtime(){
 const owner=uid; let timer, running=false, pending=false;
 const refresh=()=>{if(uid!==owner)return;pending=true;clearTimeout(timer);timer=setTimeout(async()=>{
 if(running)return;running=true;
 try{while(pending&&uid===owner){pending=false;if(e('mainShell').hidden)continue;if(typeof load==='function')await load();}}
 catch(err){console.warn('Live marks refresh failed',err);}finally{running=false;if(pending)refresh();}
 },250);};
 const channel=db.channel('marks-live:'+owner).on('postgres_changes',{event:'INSERT',schema:'public',table:'private_marks_v22',filter:'user_id=eq.'+owner},refresh).on('postgres_changes',{event:'UPDATE',schema:'public',table:'private_marks_v22',filter:'user_id=eq.'+owner},refresh).subscribe(status=>{if(status==='SUBSCRIBED')refresh();});
 // DELETE events cannot be owner-filtered reliably in Postgres Changes.
 // Private periodic reconciliation handles deletes and missed events without exposing other users' IDs.
 const poll=setInterval(()=>{if(!document.hidden)refresh();},5000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 window.addEventListener('online',refresh);
 window.addEventListener('pagehide',()=>{clearInterval(poll);clearTimeout(timer);db.removeChannel(channel);},{once:true});
}

const original=window.fetch.bind(window);
const result=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
async function marks(){let out=[];for(let i=0;;i+=500){const rows=check(await db.from('private_marks_v22').select('*').eq('user_id',uid).order('exam_date').order('id').range(i,i+499));out.push(...rows);if(rows.length<500)return out;}}
async function state(){return check(await db.from('tracker_state_v23').select('state').eq('user_id',uid).maybeSingle())?.state||{};}
async function save(s){check(await db.from('tracker_state_v23').upsert({user_id:uid,state:s}));}
async function api(path,options){if(!uid)throw Error('Sign in first');const method=options.method||'GET', b=JSON.parse(options.body||'{}');const s=await state();const subs=['Combined Maths','Physics',s.subject].filter(Boolean);const day=new Date(Date.now()+19800000).toISOString().slice(0,10),d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-d.getUTCDay());const week=d.toISOString().slice(0,10);s.links??=[];s.papers??=[];s.reminders??={};s.notices??=[];s.milestones??={};const due=subs.filter(x=>!(s.reminders[week+':'+x]>day));const notify=(id,title,message,emoji)=>{if(!s.notices.some(n=>n.id===id))s.notices.unshift({id,title,message,emoji,seen:0,created_at:new Date().toISOString()});};
if(path==='/api/subject-choice'){if(method==='POST'){if(!['ICT','Chemistry'].includes(b.subject))throw Error('Choose a subject');s.subject=b.subject;await save(s);}return {subject:s.subject||null};}
if(path==='/api/marks'){if(method==='GET')return (await marks()).filter(m=>subs.includes(m.subject));const r={subject:b.subject,exam_name:b.exam_name.trim(),exam_date:b.exam_date,marks:Number(b.marks),max_marks:Number(b.max_marks)};if(!subs.includes(r.subject))throw Error('Invalid subject');return check(await (b.id?db.from('private_marks_v22').update(r).eq('id',b.id).eq('user_id',uid):db.from('private_marks_v22').insert({...r,user_id:uid})).select().single());}
if(path.startsWith('/api/marks/')){check(await db.from('private_marks_v22').delete().eq('id',path.split('/').pop()).eq('user_id',uid));return {ok:true};}
if(path==='/api/backup-status')return {last:null};
if(path==='/api/class-links'){if(method==='GET')return s.links;if(!subs.includes(b.subject)||!/^https?:\/\//i.test(b.url))throw Error('Enter a valid https:// or http:// URL');const r={id:b.id||crypto.randomUUID(),subject:b.subject,name:b.name,url:b.url};s.links=s.links.filter(x=>x.id!==r.id);s.links.push(r);await save(s);return r;}
if(path.startsWith('/api/class-links/')){s.links=s.links.filter(x=>x.id!==decodeURIComponent(path.split('/').pop()));await save(s);return {ok:true};}
if(path==='/api/papers'){if(method==='GET')return {subjects:subs,day,due,history:s.papers.filter(x=>subs.includes(x.subject))};if(!subs.includes(b.subject))throw Error('Invalid subject');if(b.unlockYear!==undefined)s.papers=s.papers.filter(x=>!(x.subject===b.subject&&x.year===b.unlockYear&&x.kind==='Full Paper'));else{if(!b.defer)for(const year of b.years||[]){if(s.papers.some(x=>x.subject===b.subject&&x.year===year&&x.kind==='Full Paper'))continue;for(const lesson of b.kind==='Lesson-wise Past Papers'?b.lessons||[]:['']){if(!s.papers.some(x=>x.subject===b.subject&&x.year===year&&x.kind===b.kind&&x.lesson===lesson))s.papers.push({subject:b.subject,year,kind:b.kind,lesson,completed_at:day});}if(b.kind==='Full Paper')notify('full-paper:'+b.subject+':'+year,'Full Paper Completed!',b.subject+' — '+year,'🎉');}s.reminders[week+':'+b.subject]=b.defer?new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString().slice(0,10):'9999-12-31';}await save(s);return {ok:true};}
if(path==='/api/notifications'){if(method==='GET'){const n=s.notices.length;for(const subject of due)notify('paper:'+subject+':'+day,'Weekly Past Paper Reminder',subject+' — Have you completed a past paper?','📚');if(n!==s.notices.length)await save(s);return s.notices;}if(b.action==='read'||b.action==='clear')s.notices.forEach(x=>{if(x.seen!==2)x.seen=b.action==='clear'?2:1;});else if(b.action==='add')notify(crypto.randomUUID(),b.title,b.message,b.emoji);await save(s);return {ok:true};}
if(path==='/api/milestones'){let changed=false;for(const m of await marks())for(const level of [40,50])if(m.marks/m.max_marks*100>=level){const name=m.subject+' — '+level+'% Milestone';if(!s.milestones[name]){s.milestones[name]=new Date().toISOString();notify('milestone:'+name,'Congratulations!',name,'🏆');changed=true;}}if(changed)await save(s);return Object.entries(s.milestones).map(([name,unlocked_at])=>({name,unlocked_at}));}throw Error('Unknown request');}
window.fetch=(path,options={})=>{if(typeof path!=='string'||!path.startsWith('/api/'))return original(path,options);const job=queue.then(()=>api(path,options)).then(x=>result(x),err=>result({error:err.message},400));queue=job.then(()=>{});return job;};run(start);
})();
