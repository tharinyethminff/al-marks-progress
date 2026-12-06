// Self-contained PDF writer; no network or extra packages needed.
function makeReportPDF(records, selection) {
  const pages=[]; let ops=[], y=0;
  const clean=s=>String(s).replace(/[^\x20-\x7e]/g,'?').replace(/[\\()]/g,'\\$&');
  const text=(x,y,s,size=11)=>ops.push(`BT /F1 ${size} Tf 0.12 0.17 0.25 rg 1 0 0 1 ${x} ${y} Tm (${clean(s)}) Tj ET`);
  const line=(x1,y1,x2,y2,c='0.8 0.83 0.88')=>ops.push(`${c} RG 1 w ${x1} ${y1} m ${x2} ${y2} l S`);
  const page=(subject,continued=false)=>{if(ops.length)pages.push(ops.join('\n'));ops=[];text(40,800,'A/L 2027 | PERFORMANCE REPORT',17);text(40,774,subject+(continued?' (continued)':''),14);text(40,754,'Generated: '+new Date().toLocaleDateString('en-GB'),10);line(40,742,555,742);y=720;};
  const row=(s)=>{if(y<55){page(current,true);}text(40,y,s);y-=17;};
  let current='';
  for(const subject of subjects.filter(s=>selection==='all'||s===selection)){
    current=subject;page(subject);const g=records.filter(m=>m.subject===subject);const scores=g.map(pct);const n=g.length;const avg=n?scores.reduce((a,b)=>a+b,0)/n:null;const f=v=>v==null?'N/A':fmt(v);
    row(`Tests: ${n}     Average: ${f(avg)}     Highest: ${f(n?Math.max(...scores):null)}     Lowest: ${f(n?Math.min(...scores):null)}`);
    row(`Recent improvement: ${n>1?(scores[n-1]-scores[n-2]).toFixed(2)+' percentage points':'N/A'}`);
    row(`Target: 90%     Gap: ${n?Math.max(0,90-avg).toFixed(2)+' percentage points':'N/A'}`);
    const x=70, bottom=475, width=470, height=165;
    for(let i=0;i<=4;i++){const yy=bottom+i*height/4;line(x,yy,x+width,yy,'0.88 0.91 0.94');text(40,yy-3,String(i*25)+'%',9);}
    const target=bottom+.9*height;ops.push(`0.12 0.55 0.25 RG 1 w [5 4] 0 d ${x} ${target} m ${x+width} ${target} l S [] 0 d`);text(470,target+5,'90% Target',9);
    const px=i=>x+15+(n===1?(width-30)/2:i*(width-30)/Math.max(1,n-1));
    const py=v=>bottom+v*height/100;
    if(n>1)ops.push('0.15 0.36 0.78 RG 2 w '+scores.map((v,i)=>`${px(i)} ${py(v)} ${i?'l':'m'}`).join(' ')+' S');
    const stride=Math.max(1,Math.ceil(n/10));
    scores.forEach((v,i)=>{const xx=px(i),yy=py(v),r=3,k=r*.55228475;ops.push(`0.15 0.36 0.78 rg ${xx+r} ${yy} m ${xx+r} ${yy+k} ${xx+k} ${yy+r} ${xx} ${yy+r} c ${xx-k} ${yy+r} ${xx-r} ${yy+k} ${xx-r} ${yy} c ${xx-r} ${yy-k} ${xx-k} ${yy-r} ${xx} ${yy-r} c ${xx+k} ${yy-r} ${xx+r} ${yy-k} ${xx+r} ${yy} c f`);if(i%stride===0||i===n-1){text(xx-10,yy+(v>=85?-15:9),Number(v.toFixed(2))+'%',9);text(xx-8,bottom-14,'T'+(i+1),9);}});
    if(!n)text(210,560,'No results recorded');text(70,445,'Tests in chronological order - dates and exact scores below',10);y=420;
    const changes=scores.slice(1).map((v,i)=>v-scores[i]);const badges=[['40% Milestone',!!milestoneDates[subject+' — 40% Milestone']],['50% Milestone',!!milestoneDates[subject+' — 50% Milestone']],['First Step',n>=1],['Great Improvement',changes.some(v=>v>=10)],['Personal Best',scores.some((v,i)=>i>0&&v>Math.max(...scores.slice(0,i)))],['Paper Challenger',n>=25],['Paper Master',n>=50],['Target Achieved',scores.some(v=>v>=90)],['75% Club',scores.some(v=>v>=75)],['90% Club',scores.filter(v=>v>=90).length>=3],['Comeback',changes.some((v,i)=>i>0&&changes[i-1]<0&&v>0)],['Consistent Progress',changes.some((v,i)=>i>0&&changes[i-1]>0&&v>0)],['Paper Champion',n>=75],['Perfect Score',scores.includes(100)],['Ten Tests',n>=10]];
    row('Subject achievements:');const unlocked=badges.filter(b=>b[1]).map(b=>b[0]);if(!unlocked.length)row('None yet');else for(let i=0;i<unlocked.length;i+=3)row(unlocked.slice(i,i+3).join(' | '));
    row('Date                 Test / marks / percentage');line(40,y+8,555,y+8);for(const m of g){row(`${m.exam_date}    ${m.marks}/${m.max_marks}    ${fmt(pct(m))}`);const name=String(m.exam_name);for(let i=0;i<name.length;i+=75)row('    '+name.slice(i,i+75));}
  }
  if(ops.length)pages.push(ops.join('\n'));
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];const kids=[];
  for(const stream of pages){const id=objects.length+1;kids.push(id+' 0 R');objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${id+1} 0 R >>`);objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);}
  objects[1]=`<< /Type /Pages /Count ${kids.length} /Kids [${kids.join(' ')}] >>`;let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`;});const xref=pdf.length;pdf+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;return pdf;
}
function openReport(){ $('dashboardView').hidden=true;$('achievementView').hidden=true;$('reportView').hidden=false;window.scrollTo(0,0); }
$('openReport').onclick=openReport;$('exportReport').onclick=openReport;$('reportBack').onclick=()=>showAchievements(false);
$('downloadReport').onclick=async()=>{const b=$('downloadReport');b.disabled=true;try{const records=await request('/api/marks');const choice=$('reportSubject').value;const pdf=makeReportPDF(records,choice);const url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download='AL-2027-'+choice.replaceAll(' ','-')+'-report.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);$('reportStatus').textContent='PDF download requested.';}catch(e){$('reportStatus').textContent=e.message;}finally{b.disabled=false;}};

// V123: Clean Academic study-partner report. Render locally; never upload report data.
async function makePartnerPDF123(records, name) {
  const valid=records.filter(m=>Number(m.max_marks)>0&&Number.isFinite(Number(m.marks)/Number(m.max_marks)));
  const percent=m=>100*Number(m.marks)/Number(m.max_marks), avg=g=>g.length?g.reduce((s,m)=>s+percent(m),0)/g.length:null;
  const fmt=v=>v===null?'N/A':v.toFixed(2)+'%';
  const order=['Combined Maths','Physics','ICT','Chemistry'];
  const groups=[...new Set(valid.map(m=>String(m.subject)))].sort((a,b)=>(order.indexOf(a)<0?99:order.indexOf(a))-(order.indexOf(b)<0?99:order.indexOf(b))||a.localeCompare(b));
  const rows=groups.flatMap(s=>valid.filter(m=>m.subject===s).sort((a,b)=>String(a.exam_date).localeCompare(String(b.exam_date))||String(a.exam_name).localeCompare(String(b.exam_name),undefined,{numeric:true,sensitivity:'base'})));
  const date=new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
  const logo=new Image(); logo.src='app-icon-192.png'; try{await logo.decode();}catch{}
  const W=595,H=842,scale=2,ink='#142b40',teal='#126a82',muted='#53687b',border='#d7e2ec',light='#f1f5f8';
  const images=[];let offset=0;
  do {
    const page=images.length+1,canvas=document.createElement('canvas');canvas.width=W*scale;canvas.height=H*scale;
    const c=canvas.getContext('2d',{alpha:false});c.scale(scale,scale);c.fillStyle='#fff';c.fillRect(0,0,W,H);
    function text(s,x,y,size=10,color=ink,bold=false,align='left'){c.font=`${bold?'600':'400'} ${size}px Arial, sans-serif`;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(String(s),x,y);}
    function box(x,y,w,h,color,stroke=null,r=8){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
    function fit(s,w,size=9,bold=false){c.font=`${bold?'600':'400'} ${size}px Arial, sans-serif`;let t=String(s??'').replace(/[\r\n\t]/g,' ');if(c.measureText(t).width<=w)return t;let a=Array.from(t);while(a.length&&c.measureText(a.join('')+'…').width>w)a.pop();return a.join('')+'…';}
    function wrap(s,w,size=9){c.font=`400 ${size}px Arial, sans-serif`;const out=[];let line='';for(const ch of Array.from(String(s??'').replace(/[\r\n\t]/g,' '))){if(line&&c.measureText(line+ch).width>w){out.push(line);line='';}line+=ch;}out.push(line);return out;}
    function rule(y){c.strokeStyle=border;c.lineWidth=.7;c.beginPath();c.moveTo(38,y);c.lineTo(557,y);c.stroke();}
    c.fillStyle=teal;c.fillRect(0,0,W,6);
    if(logo.naturalWidth)c.drawImage(logo,38,39,38,38);
    text('A/L MARKS TRACKER',88,48,10,teal,true);text('Study Partner Report',88,72,23,ink,true);text('PROGRESS REPORT',557,48,8,muted,true,'right');
    text(fit(name||'Study partner',390,14,true),38,104,14,ink,true);text(date,557,104,10,muted,false,'right');text('Read-only progress snapshot | Shared with permission',38,123,9,muted);
    let y=147;
    if(page===1){
      const metrics=[['Overall average',fmt(avg(valid))],['Papers recorded',String(valid.length)],['Subjects',String(groups.length)]];
      metrics.forEach(([label,value],i)=>{const x=38+i*177.5;box(x,y,164,63,light,border,10);text(label,x+12,y+18,9,muted);text(value,x+12,y+46,24,teal,true);});y+=88;
      text('Subject performance',38,y,13,ink,true);y+=12;
      const gh=Math.max(45,groups.length*44+20);box(38,y,519,gh,light,border,10);
      groups.forEach((s,i)=>{const v=avg(valid.filter(m=>m.subject===s)),yy=y+21+i*44;const color=s==='Combined Maths'?'#0891b2':s==='Physics'?'#7c3aed':'#db2777';text(fit(s,420,11,true),53,yy,11,ink,true);text(fmt(v),542,yy,11,ink,true,'right');box(53,yy+10,489,8,'#e2e8ee',null,4);const width=489*Math.min(100,Math.max(0,v))/100;if(width>0)box(53,yy+10,width,8,color,null,Math.min(4,width/2));});
      if(!groups.length)text('No results recorded yet.',53,y+26,10,muted);y+=gh+24;
    }
    text(page===1?'Paper results':'Paper results (continued)',38,y,13,ink,true);y+=12;
    box(38,y,519,25,teal,null,5);text('SUBJECT',47,y+16,8,'#fff',true);text('PAPER',192,y+16,8,'#fff',true);text('DATE',350,y+16,8,'#fff',true);text('MARK',548,y+16,8,'#fff',true,'right');y+=25;
    let prev='';
    if(!rows.length){text('No paper results recorded.',47,y+19,10,muted);y+=28;}
    while(offset<rows.length){const m=rows[offset],subject=String(m.subject),lines=wrap(m.exam_name,150),height=Math.max(20,lines.length*11+9);if(y+height>785)break;
      if(offset%2===0){c.fillStyle=light;c.fillRect(38,y,519,height);}
      if(subject!==prev)text(fit(subject,137,9,true),47,y+13,9,ink,true);
      lines.forEach((s,i)=>text(s,192,y+13+i*11,9));text(fit(m.exam_date,110,9),350,y+13,9,muted);text(fmt(percent(m)),548,y+13,10,ink,true,'right');prev=subject;y+=height;offset++;
    }
    rule(y);rule(798);text('PRIVATE | Shared with permission',38,814,8,muted);text('Page '+page,557,814,8,muted,false,'right');
    const data=atob(canvas.toDataURL('image/jpeg',.94).split(',')[1]);images.push({data,w:canvas.width,h:canvas.height});canvas.width=canvas.height=1;
  } while(offset<rows.length);
  // Assemble byte-accurate PDF with one JPEG XObject per page.
  const objects=['<< /Type /Catalog /Pages 2 0 R >>',''];const kids=[];
  for(const im of images){const id=objects.length+1;kids.push(id+' 0 R');const content=`q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
    objects.push(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.data.length} >>\nstream\n${im.data}\nendstream`);
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  }
  objects[1]=`<< /Type /Pages /Count ${kids.length} /Kids [${kids.join(' ')}] >>`;
  let pdf='%PDF-1.4\n',offsets=[];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`;});const xref=pdf.length;pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n${offsets.map(o=>String(o).padStart(10,'0')+' 00000 n ').join('\n')}\ntrailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([Uint8Array.from(pdf,s=>s.charCodeAt(0))],{type:'application/pdf'});
}
