(()=>{
// Close only on a genuine backdrop click, not on dialog padding or a drag.
function enableBackdropClose(dialog, canClose = () => true) {
  let outsideDown = false;
  function outside(e) {
    const r = dialog.getBoundingClientRect();
    return e.target === dialog && (e.clientX < r.left || e.clientX >= r.right || e.clientY < r.top || e.clientY >= r.bottom);
  }
  dialog.addEventListener('pointerdown', e => { outsideDown = outside(e); });
  dialog.addEventListener('click', e => {
    if (outsideDown && outside(e) && canClose()) dialog.close();
    outsideDown = false;
  });
  dialog.addEventListener('close', () => { outsideDown = false; });
}

 const nav=document.getElementById('classLinks');let active='',third='',sites=[],editing=null;
 const dialog=document.createElement('dialog');dialog.className='glass class-sites-dialog';dialog.innerHTML=`<div class="class-sites-head"><h2></h2><button type="button" class="ghost close-sites">Close</button></div><div class="class-sites-list"></div><button type="button" class="ghost add-site">+ Add URL</button><form hidden class="class-site-form"><label>Website Name<input name="name" required maxlength="120" placeholder="Class website name"></label><label>Website URL<input name="url" type="url" required maxlength="2048" placeholder="https://example.com"></label><div class="class-site-actions"><button class="primary" type="submit">Save Website</button><button class="ghost cancel-site" type="button">Cancel</button></div></form><p role="status" class="site-error"></p>`;document.body.append(dialog);
 enableBackdropClose(dialog);
 enableBackdropClose(document.getElementById("subjectSetup"), () => !document.getElementById("cancelSubjectSetup").hidden);
 const q=s=>dialog.querySelector(s),form=q('form'),err=q('.site-error');
 function edit(site){editing=site?.id||null;form.elements.name.value=site?.name||'';form.elements.url.value=site?.url||'';form.hidden=false;form.elements.name.focus();}
 function draw(){q('h2').textContent=active;const list=q('.class-sites-list');list.replaceChildren();const rows=sites.filter(s=>s.subject===active);if(!rows.length)list.textContent='No websites added yet';for(const site of rows){const row=document.createElement('div');row.className='class-site-row';const info=document.createElement('div');const name=document.createElement('strong');name.textContent=site.name;info.append(name);row.append(info);const openLink=document.createElement('a');openLink.className='class-site-open';openLink.textContent='Open ↗';openLink.href=/^https?:\/\//i.test(site.url)?site.url:'https://'+site.url;openLink.target=new URLSearchParams(location.search).get('desktop')==='1'?'_self':'_blank';openLink.rel='noopener noreferrer';if(openLink.target==='_self'){openLink.title='Opens in this window. Reopen Marks Tracker to return.';openLink.addEventListener('click',async e=>{e.preventDefault();if(await window.trackerConfirm('Open this website in the desktop window? Close and reopen Marks Tracker to return.'))location.assign(openLink.href);});}row.append(openLink);for(const [label,action] of [['Edit',()=>edit(site)],['Delete',async()=>{if(!await window.trackerConfirm('Delete this website link?'))return;try{await request('/api/class-links/'+encodeURIComponent(site.id),{method:'DELETE'});await refresh();}catch(e){err.textContent=e.message;}}]]){const b=document.createElement('button');b.type='button';b.className='ghost';b.textContent=label;b.onclick=action;row.append(b);}list.append(row);}}
 async function refresh(){sites=await request('/api/class-links');for(const b of nav.children)b.dataset.saved=String(sites.some(s=>s.subject===b.dataset.subject));if(active)draw();}
 async function open(subject){active=subject;form.hidden=true;err.textContent='';draw();if(!dialog.open)dialog.showModal();try{await refresh();}catch(e){err.textContent=e.message;}}
 function render(subject){third=subject;nav.replaceChildren();for(const s of ['Combined Maths','Physics',third]){const b=document.createElement('button');b.type='button';b.className='ghost class-link';b.textContent=s;b.dataset.subject=s;b.onclick=()=>open(s);nav.append(b);}refresh().catch(()=>{});}
 q('.close-sites').onclick=()=>dialog.close();q('.add-site').onclick=()=>edit(null);q('.cancel-site').onclick=()=>{form.hidden=true;};form.onsubmit=async e=>{e.preventDefault();err.textContent='';const b=form.querySelector('[type=submit]');b.disabled=true;try{await request('/api/class-links',{method:'POST',body:JSON.stringify({id:editing,subject:active,name:form.elements.name.value,url:form.elements.url.value})});form.hidden=true;await refresh();}catch(e){err.textContent=e.message;}finally{b.disabled=false;}};
 window.addEventListener('tracker-subject',e=>render(e.detail));if(!document.getElementById('mainShell').hidden)render(subjects[2]);
})();
