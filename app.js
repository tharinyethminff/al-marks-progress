const neonGraph = {id:"neonGraph",beforeDatasetDraw(chart,args){const c=chart.ctx;c.save();c.shadowColor=chart.data.datasets[args.index].borderColor;c.shadowBlur=12;},afterDatasetDraw(chart){chart.ctx.restore();},afterDatasetsDraw(chart){const c=chart.ctx;const used=[];c.save();c.font="bold 11px system-ui";c.textAlign="center";c.textBaseline="bottom";chart.data.datasets.forEach((d,i)=>{if(!chart.isDatasetVisible(i))return;const points=chart.getDatasetMeta(i).data;points.forEach((p,j)=>{if(d.data[j]==null||p.skip)return;const label=d.data[j]+"%";const w=c.measureText(label).width;let x=Math.max(chart.chartArea.left+w/2,Math.min(chart.chartArea.right-w/2,p.x)),y=p.y-9; if(y<chart.chartArea.top+13)y=p.y+23;const box=[x-w/2-3,y-13,x+w/2+3,y+2];if(used.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]))return;used.push(box);c.fillStyle=d.borderColor;c.strokeStyle="#101827";c.lineWidth=3;c.strokeText(label,x,y);c.fillText(label,x,y);});});c.restore();}};
const cfg=window.PUBLIC_CONFIG||{};
const msg=document.getElementById("message");
const subjects=["Combined Maths","Physics"];
const colors={"Combined Maths":"#5ce1e6","Physics":"#a78bfa","ICT":"#fb83bd","Chemistry":"#fb83bd"};
async function start(){
 if(!cfg.SUPABASE_URL||cfg.SUPABASE_URL.startsWith("PASTE_")||!cfg.SUPABASE_ANON_KEY||cfg.SUPABASE_ANON_KEY.startsWith("PASTE_")){msg.textContent="Online view is not configured yet. See SETUP.md.";return;}
 try{
  const r=await fetch(cfg.SUPABASE_URL+"/rest/v1/marks?select=subject,exam_name,exam_date,marks,max_marks&order=exam_date.asc",{headers:{apikey:cfg.SUPABASE_ANON_KEY,Authorization:"Bearer "+cfg.SUPABASE_ANON_KEY}});
  if(!r.ok)throw new Error("Could not load shared results.");
  const rows=await r.json(); if(rows.some(m=>m.subject==="ICT")) subjects.push("ICT"); if(rows.some(m=>m.subject==="Chemistry")) subjects.push("Chemistry");const pct=x=>100*Number(x.marks)/Number(x.max_marks);
  const avg=rows.length?rows.reduce((a,x)=>a+pct(x),0)/rows.length:null;
  document.getElementById("average").textContent=avg===null?"—":avg.toFixed(1)+"%";
  document.getElementById("count").textContent=rows.length;
  const labels=[...new Set(rows.map(x=>x.exam_date+" · "+x.exam_name))];
  new Chart(document.getElementById("chart"),{type:"line",data:{labels,datasets:subjects.map(s=>({label:s,data:labels.map(l=>{const x=rows.find(r=>r.subject===s&&r.exam_date+" · "+r.exam_name===l);return x?Number(pct(x).toFixed(1)):null}),borderColor:colors[s],tension:.4,borderWidth:3,pointRadius:5,spanGaps:true,pointBackgroundColor:"#11172a",pointBorderColor:colors[s],pointBorderWidth:2}))},plugins:[neonGraph],options:{layout:{padding:{top:22,right:12}},animation:{duration:1100,easing:"easeOutQuart"},responsive:true,maintainAspectRatio:false,interaction:{mode:"index",intersect:false},plugins:{legend:{labels:{color:"#dce2f8"}},tooltip:{callbacks:{label:c=>c.dataset.label+": "+c.parsed.y+"%"}}},scales:{x:{ticks:{color:"#929ab5"},grid:{color:"#ffffff0b"}},y:{min:0,max:100,ticks:{color:"#929ab5",callback:v=>v+"%"},grid:{color:"#ffffff12"}}}}});
  msg.textContent=rows.length?"Last updated from the owner's cloud database.":"No results have been synced yet.";
 }catch(e){msg.textContent=e.message;}
}
start();