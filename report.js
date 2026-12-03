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
