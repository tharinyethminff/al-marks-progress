(()=>{let queue=Promise.resolve();function show(message,confirm){const task=()=>new Promise(resolve=>{const d=document.createElement('dialog');d.className='tracker-message';const h=document.createElement('h3');h.textContent=confirm?'Please confirm':'Notice';const p=document.createElement('p');p.textContent=String(message);const actions=document.createElement('div');actions.className='tracker-message-actions';let answer=false;function button(label,cls,value){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=()=>{answer=value;d.close()};actions.append(b);return b;}if(confirm)button('Cancel','ghost',false).autofocus=true;button(confirm?'Continue':'OK','primary',true);d.append(h,p,actions);d.addEventListener('close',()=>{d.remove();resolve(answer)},{once:true});document.body.append(d);d.showModal();});const result=queue.then(task);queue=result.catch(()=>{});return result;}window.trackerConfirm=message=>show(message,true);window.trackerNotice=message=>show(message,false);})();



// V117: one history sentinel for the modal stack, one dismissal per event.
(()=>{
 const required=d=>['nameSetup','verifyDialog','recoveryDialog'].includes(d.id)||(d.id==='subjectSetup'&&document.getElementById('cancelSubjectSetup')?.hidden);
 const stack=[];const marker='trackerModal117';let pending=false,down=null;
 const isOpen=d=>d.isConnected&&d.open;
 function prune(){for(let i=stack.length-1;i>=0;i--)if(!isOpen(stack[i]))stack.splice(i,1);}
 function top(){prune();return stack.at(-1)||null;}
 window.trackerTopDialog=top;
 function arm(){if(pending)return;const d=top();if(d&&!history.state?.[marker])history.pushState({...history.state,[marker]:true},'',location.href);else if(!d&&history.state?.[marker]){pending=true;history.back();}}
 // Record actual opening order, not DOM order. Static dialogs can reopen in any order.
 const nativeShow=HTMLDialogElement.prototype.showModal;
 HTMLDialogElement.prototype.showModal=function(...args){const was=this.open;const result=nativeShow.apply(this,args);if(!was&&this.open){prune();stack.push(this);arm();}return result;};
 function closeTop(){const d=top();if(!d||required(d))return;const ev=new Event('cancel',{cancelable:true});if(d.dispatchEvent(ev)&&d.open)d.close();}
 function outside(d,e){const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom);}
 document.addEventListener('pointerdown',e=>{const d=top();down=d&&outside(d,e)?d:null;},true);
 document.addEventListener('pointercancel',()=>{down=null;},true);
 document.addEventListener('click',e=>{const d=top(),hit=down&&down===d&&outside(d,e);down=null;if(hit){e.preventDefault();e.stopImmediatePropagation();closeTop();}},true);
 // Native Escape dispatches cancel only to the top modal. Required dialogs remain open.
 document.addEventListener('cancel',e=>{if(e.target instanceof HTMLDialogElement&&required(e.target))e.preventDefault();},true);
 new MutationObserver(()=>{prune();arm();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
 window.addEventListener('popstate',()=>{if(pending){pending=false;arm();return;}if(!history.state?.[marker]&&top()){closeTop();arm();}else arm();});
 // Discard stale history marker after a reload without closing any popup.
 if(history.state?.[marker]){const state={...history.state};delete state[marker];history.replaceState(state,'',location.href);}
})();
