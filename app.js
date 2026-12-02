const subjects = ["Combined Maths", "Physics", "ICT"];
const colors = { "Combined Maths": "#5ce1e6", "Physics": "#a78bfa", "ICT": "#fb83bd", "Chemistry": "#fb83bd" };
let chart; let milestoneDates={};
let allMarks=[]; let editId=null;
let pendingDeleteId = null;
const $ = id => document.getElementById(id);
const pct = m => m.max_marks ? (m.marks / m.max_marks) * 100 : 0;
const fmt = n => `${n.toFixed(1).replace(/\.0$/, "")}%`;

async function request(url, options={}) {
  const r = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!(r.headers.get("content-type") || "").includes("application/json")) throw new Error("Wrong or outdated server response (HTTP " + r.status + "). Close the tracker and run START.bat from the updated folder.");
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "Request failed");
  return data;
}
async function load() {
  const marks = await request("/api/marks");
  allMarks=marks; try{milestoneDates=Object.fromEntries((await request("/api/milestones")).map(x=>[x.name,x.unlocked_at]));}catch(e){console.error(e);} render(marks); renderExtras(marks); refreshBackup();
}
// V82: recognize numbered papers without modifying saved names.
function paperNumber(name){
 const text=String(name??'').normalize('NFKC').trim().toLowerCase();
 const match=text.match(/^(?:([a-z]+)[\s._#:-]*)?(\d+)$/);
 if(!match)return null;
 const word=match[1]||'';
 function distance(a,b){let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]!==b[j-1]));row=next;}return row[b.length];}
 if(word&&distance(word,'paper')>1&&!['paepr','paepr','papre','ppaer','pa per'].includes(word))return null;
 const n=Number(match[2]);return Number.isSafeInteger(n)&&n>0?n:null;
}
function dateOrder(a,b){return String(a.exam_date).localeCompare(String(b.exam_date))||String(a.exam_name).localeCompare(String(b.exam_name))||String(a.id).localeCompare(String(b.id));}
function paperOrder(a,b){const x=paperNumber(a.exam_name),y=paperNumber(b.exam_name);if(x!==null&&y!==null)return x-y||dateOrder(a,b);if(x!==null)return -1;if(y!==null)return 1;return dateOrder(a,b);}
function comparisonFor(mark, marks) {
 const numbered=paperNumber(mark.exam_name)!==null;
 const earlier=marks.filter(m=>m.subject===mark.subject&&m.id!==mark.id&&(paperNumber(m.exam_name)!==null)===numbered&&paperOrder(m,mark)<0).sort(paperOrder);
 const previous=earlier.at(-1);
  if (!previous) return { emoji: "🌱", label: "First result", kind: "first", delta: null };
  const delta = pct(mark) - pct(previous);
  if (delta > 0.05) return { emoji: "🎉", label: `Up ${delta.toFixed(1)}%`, kind: "up", delta };
  if (delta < -0.05) {
    const drop = Math.abs(delta);
    if (drop < 5) return { emoji: "😕", label: `Down ${drop.toFixed(1)}%`, kind: "small-drop", delta };
    if (drop < 10) return { emoji: "😟", label: `Down ${drop.toFixed(1)}%`, kind: "medium-drop", delta };
    if (drop < 20) return { emoji: "😢", label: `Down ${drop.toFixed(1)}%`, kind: "large-drop", delta };
    return { emoji: "😭", label: `Down ${drop.toFixed(1)}%`, kind: "big-drop", delta };
  }
  return { emoji: "🙂", label: "Steady", kind: "same", delta: 0 };
}
function showToast(emoji, title, message, kind="up") {
  window.pushNotice?.(emoji,title,message);
  const toast = $("feedbackToast"); toast.className = `feedback-toast show ${kind}`;
  $("toastEmoji").textContent = emoji; $("toastTitle").textContent = title; $("toastMessage").textContent = message;
  clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 5200);
}
function render(marks) {
  const avg = arr => arr.length ? arr.reduce((s,m)=>s+pct(m),0)/arr.length : null;
  const overall = avg(marks);
  $("overall").innerHTML = overall === null ? '—<small>%</small>' : `${fmt(overall).replace('%','')}<small>%</small>`;
  $("testCount").textContent = marks.length;
  const subjectAvgs = subjects.map(s => ({s, a:avg(marks.filter(m=>m.subject===s)), count:marks.filter(m=>m.subject===s).length}));
  const ranked = subjectAvgs.filter(x=>x.a!==null).sort((a,b)=>b.a-a.a);
  $("bestSubject").textContent = ranked.length ? ranked[0].s : "—";
  $("bestFoot").textContent = ranked.length ? `${fmt(ranked[0].a)} average` : "Add your first marks";
  const ids = { "Combined Maths":"maths", "Physics":"physics", "ICT":"ict", "Chemistry":"ict" };
  subjectAvgs.forEach(x=>{
    const id=ids[x.s]; $(id+"Avg").innerHTML=x.a===null?'—<small>%</small>':`${fmt(x.a).replace('%','')}<small>%</small>`;
    $(id+"Bar").style.width=(x.a||0)+"%";
    $(id+"Count").textContent=x.count?`${x.count} test${x.count===1?'':'s'} recorded`:"No tests yet";
  });
  const filtered=marks.filter(m=>$("subjectFilter").value==="All subjects"||m.subject===$("subjectFilter").value);
  $("recordCount").textContent=`${filtered.length} RECORD${filtered.length===1?'':'S'}`;
  $("records").innerHTML = filtered.slice().reverse().map(m=>{
    const mood = comparisonFor(m, marks);
    return `<div class="record"><div><div class="record-name">${escapeHtml(m.exam_name)}</div><div class="record-sub">${escapeHtml(m.subject)} · ${m.exam_date}</div><div class="record-mood ${mood.kind}">${mood.emoji} ${escapeHtml(mood.label)}</div></div>
    <div class="record-score">${fmt(pct(m))}</div><button class="ghost edit" data-id="${escapeHtml(m.id)}">Edit</button><button class="delete" data-id="${escapeHtml(m.id)}" title="Delete record">×</button></div>`;
  }).join("") || '<div class="empty-records">No results yet. Your saved tests will show here.</div>';
  $("records").querySelectorAll(".delete").forEach(b=>b.addEventListener("click",()=>openDeleteDialog(b.dataset.id)));
  $("records").querySelectorAll(".edit").forEach(b=>b.onclick=()=>beginEdit(b.dataset.id));
  drawChart(filtered);
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const neonGraph = {id:"neonGraph",beforeDatasetDraw(chart,args){const c=chart.ctx;c.save();c.shadowColor=chart.data.datasets[args.index].borderColor;c.shadowBlur=12;},afterDatasetDraw(chart){chart.ctx.restore();},afterDatasetsDraw(chart){const c=chart.ctx;const used=[];c.save();c.font="bold 11px system-ui";c.textAlign="center";c.textBaseline="bottom";chart.data.datasets.forEach((d,i)=>{if(!chart.isDatasetVisible(i))return;const points=chart.getDatasetMeta(i).data;points.forEach((p,j)=>{if(d.data[j]==null||p.skip)return;const label=d.data[j]+"%";const w=c.measureText(label).width;let x=Math.max(chart.chartArea.left+w/2,Math.min(chart.chartArea.right-w/2,p.x)),y=p.y-9; if(y<chart.chartArea.top+13)y=p.y+23;const box=[x-w/2-3,y-13,x+w/2+3,y+2];if(used.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]))return;used.push(box);c.fillStyle=d.borderColor;c.strokeStyle="#101827";c.lineWidth=3;c.strokeText(label,x,y);c.fillText(label,x,y);});});c.restore();}};
function drawChart(marks) {
  $("emptyState").style.display=marks.length?"none":"grid";
  const labels=[...new Set(marks.slice().sort(paperOrder).map(m=>m.exam_date+" · "+m.exam_name))];
  const datasets=subjects.filter(s=>$("subjectFilter").value==="All subjects"||s===$("subjectFilter").value).map(s=>({
    label:s,data:labels.map(label=>{const m=marks.find(x=>(x.exam_date+" · "+x.exam_name)===label&&x.subject===s);return m?Number(pct(m).toFixed(1)):null;}),
    borderColor:colors[s],backgroundColor:colors[s]+"18",borderWidth:2.5,tension:.38,spanGaps:true,
    pointRadius:5,pointHoverRadius:7,pointBackgroundColor:"#11172a",pointBorderColor:colors[s],pointBorderWidth:2,fill:false
  }));
  if(chart)chart.destroy();
  chart=new Chart($("progressChart"),{type:"line",data:{labels,datasets},plugins:[neonGraph],options:{layout:{padding:{top:22,right:12}},
    responsive:true,maintainAspectRatio:false,animation:{duration:1100,easing:"easeOutQuart"},transitions:{active:{animation:{duration:250}}},interaction:{mode:"index",intersect:false},
    plugins:{legend:{display:false},tooltip:{backgroundColor:"#171d33",borderColor:"#ffffff20",borderWidth:1,padding:12,titleColor:"#fff",bodyColor:"#d5dcf5",callbacks:{label:c=>` ${c.dataset.label}: ${c.parsed.y}%`}}},
    scales:{x:{grid:{color:"#ffffff0b"},ticks:{color:"#929ab5",maxRotation:0,autoSkip:true,font:{size:9}},border:{display:false}},
      y:{min:0,max:100,grid:{color:"#ffffff18"},ticks:{color:"#929ab5",callback:v=>v+"%",font:{size:9}},border:{display:false}}}
  }});
}
$("markForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const payload={subject:$("subject").value,exam_name:$("examName").value,exam_date:$("examDate").value,marks:$("marks").value,max_marks:$("maxMarks").value};
  try {
    const editing=editId!==null; if(editing) payload.id=editId;
    const before=await request("/api/marks");
    const oldBest=Math.max(-1,...before.filter(m=>m.subject===payload.subject).map(pct));
    const saved=await request("/api/marks",{method:"POST",body:JSON.stringify(payload)});
    const score=pct(saved), mood=comparisonFor(saved,before), isBest=score>oldBest+0.0001;
    $("formMessage").textContent="Saved to your private cloud account."; $("examName").value=""; $("marks").value="";
    resetEdit(); await load();
    if(editing) showToast("✓","Result updated","Your changes have been saved.","same");
    else if(isBest) showToast("🏆","New personal best!",`${payload.subject}: ${fmt(score)} — excellent work!`,"best");
    else if(mood.kind==="up") showToast("🎉","Great improvement!",`${payload.subject}: ${fmt(score)}. Keep building on this progress!`,"up");
    else if(mood.kind==="same") showToast("🙂","Steady progress","Consistency matters. Keep going!","same");
    else if(mood.kind.includes("drop")) showToast(mood.emoji,"A little setback","Don't give up! You can do better next time. 💪","down");
    else showToast("🌱","First result saved","Every journey starts somewhere. Keep going! 💪","same");
  } catch(err) { $("formMessage").textContent=err.message; }
});
function openDeleteDialog(id){pendingDeleteId=id;$("deleteDialog").classList.add("visible");$("deleteDialog").setAttribute("aria-hidden","false");}
function closeDeleteDialog(){pendingDeleteId=null;$("deleteDialog").classList.remove("visible");$("deleteDialog").setAttribute("aria-hidden","true");}
$("cancelDelete").addEventListener("click",closeDeleteDialog);
$("confirmDelete").addEventListener("click",async()=>{
  if(!pendingDeleteId)return; const id=pendingDeleteId; $("confirmDelete").disabled=true;
  try{await request("/api/marks/"+id,{method:"DELETE"});closeDeleteDialog();await load();}
  catch(err){showToast("⚠️","Could not delete",err.message,"down");}
  finally{$("confirmDelete").disabled=false;}
});
$("deleteDialog").addEventListener("click",e=>{if(e.target===$("deleteDialog"))closeDeleteDialog();});

$("examDate").value=new Date().toISOString().slice(0,10);
function resetEdit(){editId=null; $("maxMarks").value="100"; $("marks").max="100"; $("saveResult").textContent="＋ Save result"; $("cancelEdit").hidden=true;}
function beginEdit(id){const m=allMarks.find(x=>x.id===id);if(!m)return;editId=id;for(const [k,v] of Object.entries({subject:m.subject,examName:m.exam_name,examDate:m.exam_date,marks:m.marks,maxMarks:m.max_marks}))$(k).value=v;$("marks").max=String(m.max_marks);$("saveResult").textContent="Save changes";$("cancelEdit").hidden=false;$("markForm").scrollIntoView({behavior:"smooth"});}
$("cancelEdit").onclick=()=>{resetEdit();$("examName").value="";$("marks").value="";};
$("subjectFilter").onchange=()=>render(allMarks);
async function refreshBackup(){try{const b=await request("/api/backup-status");$("backupStatus").textContent=b.last?"Saved: "+new Date(b.last).toLocaleString():"Cloud account storage";}catch(e){$("backupStatus").textContent="Backup status unavailable";}}
function renderExtras(ms){const groups=subjects.map(s=>ms.filter(m=>m.subject===s).sort(paperOrder));const scores=ms.map(pct);const changes=ms.map(m=>comparisonFor(m,ms).delta).filter(x=>x!==null);const latest=ms.slice().sort(dateOrder).at(-1);const recent=latest?comparisonFor(latest,ms).delta:null;$("highest").textContent=scores.length?fmt(Math.max(...scores)):"—";$("improvement").textContent=recent==null?"—":`${recent>0?"+":""}${recent.toFixed(1)} pp`;$("targets").innerHTML=groups.map((g,i)=>{const a=g.length?g.reduce((sum,m)=>sum+pct(m),0)/g.length:null;return `<div><strong>${subjects[i]}</strong><p>${a===null?"No results":fmt(a)} / 90%</p><div class="target-track"><i style="width:${Math.min(100,(a||0)/90*100)}%;background:${colors[subjects[i]]}"></i></div><small>${a===null?"Add a result":a>=90?"Target reached!":(90-a).toFixed(1)+" percentage points to target"}</small></div>`}).join("");const badges=[["🌱","First Step","Record one test",ms.length>=1],["🔥","Great Improvement","Improve by 10 points",changes.some(x=>x>=10)],["🏆","Personal Best","Improve a previous best",groups.some(g=>g.some((m,i)=>i>0&&pct(m)>Math.max(...g.slice(0,i).map(pct))))],["🥉","Paper Challenger","25 tests",ms.length>=25],["🥈","Paper Master","50 tests",ms.length>=50],["💎","Target Achieved","Score 90%",scores.some(x=>x>=90)],["⭐","75% Club","Score 75%",scores.some(x=>x>=75)],["🌟","90% Club","Three scores of 90%",scores.filter(x=>x>=90).length>=3],["🎯","Triple Target","90% in each subject",groups.every(g=>g.some(m=>pct(m)>=90))],["🌈","Comeback","Improve after a drop",groups.some(g=>g.some((m,i)=>i>=2&&pct(g[i-1])<pct(g[i-2])&&pct(m)>pct(g[i-1])))],["📈","Consistent Progress","Three rising results",groups.some(g=>g.some((m,i)=>i>=2&&pct(m)>pct(g[i-1])&&pct(g[i-1])>pct(g[i-2])))],["🥇","Paper Champion","75 tests",ms.length>=75],["✨","Perfect Score","Score 100%",scores.includes(100)],["🧩","All Subjects","Record every subject",groups.every(g=>g.length)],["🚀","Ten Tests","Record 10 tests",ms.length>=10]];for(const subject of subjects)for(const level of [40,50]){const name=subject+" — "+level+"% Milestone";badges.push([level===40?"🥉":"🥈",name,"Congratulations! Reach "+level+"%",!!milestoneDates[name]||ms.some(m=>m.subject===subject&&pct(m)>=level)]);}renderBadges(badges); }
let previousBadges=null;
function renderBadges(badges){
  const count=badges.filter(b=>b[3]).length;
  $("achievementCount").textContent=`${count}/${badges.length}`;
  $("achievementSummary").textContent=`${count} of ${badges.length} achievements unlocked`;
  $("achievementProgress").style.width=`${count/badges.length*100}%`;
  let dates={}; try{dates=JSON.parse(localStorage.getItem("alAchievementDates:"+window.trackerUser)||"{}");}catch(e){}
  Object.assign(dates,milestoneDates);
  const newly=[];
  for(const [e,n,d,u] of badges){if(u&&!dates[n]) dates[n]=new Date().toISOString();if(!u)delete dates[n];if(u&&previousBadges&&!previousBadges.has(n))newly.push(n);}
  try{localStorage.setItem("alAchievementDates:"+window.trackerUser,JSON.stringify(dates));}catch(e){}
  $("achievements").innerHTML=badges.map(([e,n,d,u])=>`<div class="achievement ${u?"unlocked":"locked"}"><span class="achievement-icon">${u?e:"🔒"}</span><b>${n}</b><small>${d}</small><small>${u?"Unlocked · "+new Date(dates[n]).toLocaleDateString():"Locked"}</small></div>`).join("");
  previousBadges=new Set(badges.filter(b=>b[3]).map(b=>b[1]));
  if(newly.length){for(const name of newly)if(!milestoneDates[name])window.pushNotice?.("🏆","Achievement unlocked!",name);const notice=document.createElement("div");notice.className="achievement-celebration";notice.setAttribute("role","status");notice.textContent="🏆 Achievement unlocked: "+newly.join(", ");document.body.append(notice);setTimeout(()=>notice.remove(),6000);}
}
function showAchievements(open){$("reportView").hidden=true;$("dashboardView").hidden=open;$("achievementView").hidden=!open;$("openAchievements").setAttribute("aria-pressed",String(open));if(!open&&chart)requestAnimationFrame(()=>chart.resize());window.scrollTo(0,0);}
$("openAchievements").onclick=()=>showAchievements(true);
$("backDashboard").onclick=()=>showAchievements(false);

function applySubject(subject){
 subjects[2]=subject;
 for(const id of ["subject","subjectFilter","reportSubject"]){const select=$(id);const option=[...select.options].find(o=>["ICT","Chemistry"].includes(o.value));option.textContent=subject;option.value=subject;select.selectedIndex=0;}
 $("thirdSubjectLabel").textContent=subject;$("thirdLegend").textContent=subject;
 $("mainShell").hidden=false;
 window.dispatchEvent(new CustomEvent("tracker-subject",{detail:subject}));
}
function openSubjectSetup(current){const d=$("subjectSetup");for(const r of d.querySelectorAll('input[type=radio]'))r.checked=r.value===current;$("cancelSubjectSetup").hidden=!current;if(!d.open)d.showModal();}
$("subjectSettings").onclick=()=>openSubjectSetup(subjects[2]);
$("cancelSubjectSetup").onclick=()=>$("subjectSetup").close();
$("subjectSetup").addEventListener("cancel",e=>{if($("mainShell").hidden)e.preventDefault();});
$("subjectSetupForm").onsubmit=async e=>{e.preventDefault();try{const subject=new FormData(e.target).get("third");await request("/api/subject-choice",{method:"POST",body:JSON.stringify({subject})});location.reload();}catch(err){$("subjectSetupError").textContent=err.message;}};
(async()=>{try{const {subject}=await request("/api/subject-choice");if(!["ICT","Chemistry"].includes(subject)){openSubjectSetup(null);return;}applySubject(subject);await load();}catch(e){window.trackerNotice("Could not load cloud database: "+e.message);}})();
// V81 mobile dashboard navigation; desktop remains a single dashboard.
(()=>{const view=document.getElementById('dashboardView'),nav=view.querySelector('.mobile-dashboard-nav'),mq=matchMedia('(max-width:760px)');
function select(tab,scroll=true){view.dataset.mobileView=tab;for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.dashboardTab===tab));if(tab==='overview'&&typeof chart!=='undefined'&&chart)requestAnimationFrame(()=>chart.resize());if(scroll&&mq.matches)nav.scrollIntoView({block:'start',behavior:'instant'});}
nav.addEventListener('click',e=>{const b=e.target.closest('[data-dashboard-tab]');if(b)select(b.dataset.dashboardTab);});
new MutationObserver(()=>{if(mq.matches&&!document.getElementById('cancelEdit').hidden)select('add');}).observe(document.getElementById('cancelEdit'),{attributes:true,attributeFilter:['hidden']});
mq.addEventListener('change',()=>select('overview',false));})();

(()=>{const form=document.getElementById('stForm');if(!form)return;const rows=document.getElementById('stRows'),status=document.getElementById('stStatus'),checked=document.getElementById('stChecked');const apps=[['WhatsApp','#25d366'],['YouTube','#ff4545'],['Telegram','#229ed9'],['Other apps','#a78bfa']];const day=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Colombo'});const key=()=>window.trackerUser?'trackerScreen83:'+window.trackerUser+':'+day():null;const inputs=[],fills=[];let loadedKey;for(const [name,color] of apps){const row=document.createElement('div');row.className='st-row';const label=document.createElement('label');label.textContent=name+' (min)';label.style.color=color;const input=document.createElement('input');input.type='number';input.min='0';input.max='1440';input.step='1';input.required=true;input.value='0';label.append(input);const track=document.createElement('div');track.className='st-track';const fill=document.createElement('div');fill.className='st-fill';fill.style.background=color;track.append(fill);row.append(label,track);rows.append(row);inputs.push(input);fills.push(fill);}function render(){const values=inputs.map(i=>Math.max(0,Number(i.value)||0)),total=values.reduce((a,b)=>a+b,0);document.getElementById('stTotal').textContent=Math.floor(total/60)+'h '+total%60+'m';fills.forEach((f,i)=>f.style.width=(total?100*values[i]/total:0)+'%');}function load(){loadedKey=key();let d={};try{if(loadedKey)d=JSON.parse(localStorage.getItem(loadedKey)||'{}')}catch{}inputs.forEach((i,n)=>i.value=d.minutes?.[n]||0);checked.checked=!!d.checked;render();}form.addEventListener('input',render);form.addEventListener('submit',e=>{e.preventDefault();if(!key()||key()!==loadedKey){load();status.textContent='Date or account changed. Enter today’s values again.';return;}const minutes=inputs.map(i=>Number(i.value));if(minutes.reduce((a,b)=>a+b,0)>1440){status.textContent='Total cannot exceed 1440 minutes.';return;}try{localStorage.setItem(key(),JSON.stringify({minutes,checked:checked.checked}));status.textContent='Saved on this device. Background reminders are not configured.';}catch{status.textContent='Unable to save on this device.';}});document.getElementById('stClear').onclick=()=>{try{if(key())localStorage.removeItem(key());load();status.textContent='Today’s entries cleared.';}catch{status.textContent='Unable to clear entries.';}};document.getElementById('stTest').onclick=async()=>{try{if(!('Notification'in window)||!navigator.serviceWorker)throw Error('Notifications unavailable on this device.');if(await Notification.requestPermission()!=='granted')throw Error('Notification permission not granted.');const reg=await navigator.serviceWorker.getRegistration();if(!reg?.active)throw Error('Reopen the app and retry.');await reg.showNotification('Telegram Class Reminder',{body:'Class වල Telegram Group ටික බැලුවද?',tag:'telegram-reminder-test'});status.textContent='Test notification sent. Scheduled reminders are not configured.';}catch(e){status.textContent=e.message;}};document.querySelector('[data-dashboard-tab="screen"]').addEventListener('click',load);load();})();
