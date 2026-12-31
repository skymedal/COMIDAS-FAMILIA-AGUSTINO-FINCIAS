/* Comidas Familia v6 · exportar la semana a PDF (sin librerías) */
const PDF_W={R:[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,556,222,556,333,1000,556,556,333,1000,667,333,1000,556,611,556,556,222,222,333,333,350,556,1000,333,1000,500,333,944,556,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],B:[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,611,278,556,500,1000,556,556,333,1000,667,333,1000,611,611,611,611,278,278,500,500,350,556,1000,333,1000,556,333,944,611,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]};
/* Tiny PDF writer for the weekly menu: A4 landscape, Helvetica (WinAnsi), no external libraries. */
const PDF_CP={"€":128,"‚":130,"ƒ":131,"„":132,"…":133,"†":134,"‡":135,"ˆ":136,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"˜":152,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159};
function pdfWin(s){let o="";for(const ch of String(s||"")){const c=ch.codePointAt(0);if(c>=32&&c<127||c>=160&&c<=255)o+=String.fromCharCode(c);else if(PDF_CP[ch])o+=String.fromCharCode(PDF_CP[ch]);else if(ch===" "||ch==="\t")o+=" "}return o.replace(/\s+/g," ").trim()}
function pdfTextW(s,bold,size){const t=bold?PDF_W.B:PDF_W.R;let w=0;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);w+=t[c-32]||556}return w*size/1000}
function pdfWrap(s,bold,size,maxW){const words=pdfWin(s).split(" ").filter(Boolean),lines=[];let cur="";words.forEach(w=>{const t=cur?cur+" "+w:w;if(pdfTextW(t,bold,size)<=maxW||!cur)cur=t;else{lines.push(cur);cur=w}});if(cur)lines.push(cur);return lines}
function pdfEsc(s){return s.replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")}
function pdfRGB(hex){const n=parseInt(hex.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255].map(v=>v.toFixed(3)).join(" ")}
function buildWeekPdf(week,schoolLabel){
  const W=842,H=595,M=28,gap=8,cols=5,colW=(W-2*M-gap*(cols-1))/cols,pad=8,inner=colW-2*pad;
  const ops=[],C={ink:"#1F2A1E",soft:"#5C6659",line:"#D9DCCF",sky:"#2C6A9E",skyT:"#E7F0F7",olive:"#5E7424",yolk:"#F2C230",ok:"#2F6B2F",warn:"#8A5A00",plum:"#5A2D5C"};
  const text=(x,y,s,size,bold,color)=>ops.push(`BT /${bold?"F2":"F1"} ${size} Tf ${pdfRGB(color)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${pdfEsc(s)}) Tj ET`);
  const rect=(x,y,w,h,fill,stroke,lw=0.8)=>ops.push(`q ${fill?pdfRGB(fill)+" rg ":""}${stroke?pdfRGB(stroke)+" RG "+lw+" w ":""}${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fill&&stroke?"B":fill?"f":"S"} Q`);
  // header
  text(M,H-M-14,"Comidas Familia",16,true,C.ink);
  text(M,H-M-30,pdfWin("Semana del "+week.range),11,false,C.soft);
  if(schoolLabel){const s=pdfWin("Cole: "+schoolLabel);text(W-M-pdfTextW(s,true,9),H-M-14,s,9,true,C.sky)}
  const top=H-M-46,todayKey=key(new Date()),school=getSchool(),bottom=M+6;
  const layout=k=>{const cols=[];week.days.forEach((d,i)=>{
    const x=M+i*(colW+gap),body=[],y=top-pad,f=v=>v*k;
    const dt=parseDate(d.date),num=String(dt.getDate()),isToday=d.date===todayKey,numW=pdfTextW(num,true,f(22));
    body.push(()=>{if(isToday)rect(x+pad-3,y-f(25),numW+6,f(26),C.yolk,null);text(x+pad,y-f(20),num,f(22),true,C.ink)});
    const nx=x+pad+numW+6;
    body.push(()=>{text(nx,y-f(10),pdfWin(d.day),f(11),true,C.ink);text(nx,y-f(20),pdfWin(MONTHS[dt.getMonth()]),f(8.5),false,C.soft)});
    const sc=schoolCellFor(d,school),cole=sc.text,dishes=sc.dishes;
    const coleLines=dishes.length?dishes.map(dd=>pdfWrap(dd,false,f(8.5),inner-12)):[pdfWrap(cole,false,f(8.5),inner-12)];
    const lh=f(10.5),boxH=f(14)+coleLines.reduce((a,l)=>a+l.length*lh+2,0)+4,boxTop=y-f(30)-6;
    if(!sc.off)body.push(()=>{rect(x+pad,boxTop-boxH,inner,boxH,dishes.length?C.skyT:null,dishes.length?null:C.line);text(x+pad+6,boxTop-f(11),"En el cole",f(7.5),true,C.sky);let ly=boxTop-f(11)-lh;coleLines.forEach(ls=>{ls.forEach(l=>{text(x+pad+6,ly,l,f(8.5),false,dishes.length?C.ink:C.soft);ly-=lh});ly-=2})});
    let cy=boxTop-boxH-10;
    const notes=sc.off?null:sc.live?note(sc.tags,d.dinner,sc.dishes.join(" + ")):d.note,ml=f(12.5);
    [["Comida","adultos",d.lunch],["Cena","familia",d.dinner]].forEach(([lab,who,m])=>{
      const yy=cy,lines=m&&(m.parts||[]).length>1?m.parts.flatMap((pt,q)=>pdfWrap(`${q+1}º ${pt.name}`,true,f(10.5),inner)):pdfWrap(m&&m.name||"",true,f(10.5),inner);
      body.push(()=>{ops.push(`q ${pdfRGB(C.line)} RG 0.6 w ${x+pad} ${yy+4} m ${x+pad+inner} ${yy+4} l S Q`);text(x+pad,yy-f(6),lab,f(8),true,C.olive);text(x+pad+pdfTextW(lab,true,f(8))+4,yy-f(6),who,f(8),false,C.soft);lines.forEach((l,q)=>text(x+pad,yy-f(19)-q*ml,l,f(10.5),true,C.ink))});
      cy=yy-f(19)-(lines.length-1)*ml-f(14);
    });
    const nl=notes&&notes.text?pdfWrap(notes.text,false,f(7.5),inner-8):[],ny=cy,nh=f(9.5);
    if(nl.length){body.push(()=>{rect(x+pad,ny-nl.length*nh-6,inner,nl.length*nh+8,notes.class==="warn"?"#FFF3D6":"#E9F4E6",null);nl.forEach((l,q)=>text(x+pad+4,ny-f(6)-q*nh,l,f(7.5),false,notes.class==="warn"?C.warn:C.ok))});cy=ny-nl.length*nh-10}
    cols.push({x,isToday,body,h:top-cy+2})});return cols};
  // biggest text size whose tallest column still fits on the page
  let k=1.7,laid=layout(k);while(k>0.8&&Math.max(...laid.map(c=>c.h))>top-bottom){k-=0.05;laid=layout(k)}
  const colH=Math.max(...laid.map(c=>c.h));
  laid.forEach(c=>{rect(c.x,top-colH,colW,colH,"#FFFFFF",c.isToday?C.yolk:C.line,c.isToday?2:0.8);c.body.forEach(fn=>fn())});
  text(M,M-10,pdfWin("Generado el "+new Date().toLocaleDateString("es-ES")),7,false,C.soft);
  // assemble
  const content=ops.join("\n"),objs=[];
  objs.push("<< /Type /Catalog /Pages 2 0 R >>");
  objs.push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`);
  objs.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  objs.push(`<< /Title (${pdfEsc(pdfWin("Menú semana "+week.range))}) /Producer (Comidas Familia) >>`);
  let pdf="%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";const off=[];
  objs.forEach((o,i)=>{off.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`});
  const xref=pdf.length;
  pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("");
  pdf+=`trailer\n<< /Size ${objs.length+1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const bytes=new Uint8Array(pdf.length);for(let i=0;i<pdf.length;i++)bytes[i]=pdf.charCodeAt(i)&255;return bytes;
}
async function exportWeekPdf(){
  const week=getWeeks()[key(currentWeekStart)];
  if(!week){alert("Genera primero la semana para poder exportarla.");return}
  const school=getSchool(),bytes=buildWeekPdf(week,school?`${cap(school.month)} ${school.year}`:""),name=`menu-semana-${week.id}.pdf`,blob=new Blob([bytes],{type:"application/pdf"});
  const touch=window.matchMedia&&matchMedia("(pointer:coarse)").matches;
  if(touch&&navigator.canShare){try{const file=new File([blob],name,{type:"application/pdf"});if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:"Menú semana "+week.range});return}}catch(e){if(e&&e.name==="AbortError")return}}
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
