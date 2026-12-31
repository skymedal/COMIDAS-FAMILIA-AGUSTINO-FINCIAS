/* Comidas Familia v6 · lectura del PDF del comedor escolar */
if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
function clusterVals(vals,tol){const sorted=[...new Set(vals)].sort((a,b)=>a-b),out=[];sorted.forEach(v=>{if(out.length&&Math.abs(v-out[out.length-1])<tol)return;out.push(v)});return out}
/* School menu calendar-grid parser (v4.7). Pure function: input is the text items of each PDF page
   in pdf.js getTextContent() shape; output {days:{dayNum:[dish,...]}, holidays:[dayNum], rawText}. */
const SCHOOL_EN_WORDS=new Set("with and in of the bread fruit salad soup cream rice chicken egg eggs fish meat potato potatoes vegetable vegetables homemade baked stewed mixed whole wheat grain oil sauce beans bean lentils chickpeas hake mackerel salmon pork lean turkey sausages sausage fries french crunchy mashed omelette tuna yogurt yoghurt cabbage cabagge carrots carrot pumpkin broccoli star green black white boiled floured rosemary sauteed sautéed seasoned seazoned terrorific gratin vegan cheese beef lasagna bolognese garlic onion spinach peas noodles macaroni pasta tomato tomatoes spaguettis spaghetti meatballs roast roasted sauteéd zucchini fried grilled breaded stew noodle cod sole squid pie cake custard milk dessert juice beef ham pizza orange apple banana croutons au".split(" "));
const SCHOOL_ES_WORDS=new Set("con de del al a la las los y en pan fruta ensalada sopa crema arroz pollo huevo huevos pescado carne patata patatas verduras verdura casera casero horno estofada estofadas estofado variada integral integrales aceite salsa alubias lentejas garbanzos merluza caballa salmón cerdo magro pavo salchichas fritas puré tortilla atún yogur repollo zanahoria calabaza brócoli gratén estrellitas judías verdes cocido ajo rehogado rehogada salteadas salteado temporada bilbaína andaluza gallineta lomitos tomate aliñado orégano jardinera francesa pintas blancas chorizo espaguettis espaguetis macarrones lasaña boloñesa queso mixta hortelana guiso vegetal completo cubana terrorífica crujientes romero pico gallo cebolla filete albóndigas croquetas guisantes acelgas coliflor espinacas fideos plancha rebozado rebozada asado asada empanado ternera lomo bacalao calamares natural verduritas".split(" "));
function schoolLang(text){
  const words=text.toLowerCase().replace(/[^a-záéíóúüñ\s]/g," ").split(/\s+/).filter(Boolean);
  let es=0,en=0;
  if(words.some(w=>/[áéíóúñ]/.test(w)&&!SCHOOL_EN_WORDS.has(w)))es+=2;
  words.forEach(w=>{if(SCHOOL_ES_WORDS.has(w))es++;if(SCHOOL_EN_WORDS.has(w))en++});
  return es>en?"es":en>es?"en":"?";
}
function schoolCleanDish(s){
  return s.replace(/\s+/g," ")
    .replace(/(\s|^)\d{1,2}T?(-\d{1,2}T?)*\s*$/,"")        // trailing allergen codes 1-3T-6T
    .replace(/\b([A-ZÁÉÍÓÚÑ]{4,})\b/g,w=>w.charAt(0)+w.slice(1).toLowerCase()) // INTEGRAL -> Integral
    .trim();
}
/* Línea que sigue al plato anterior: empieza en minúscula, es un adjetivo suelto («Casero», «Fundido») o la anterior quedó a medias */
const SCHOOL_TAIL_RE=/^(caser[oa]s?|fundid[oa]s?|rehogad[oa]s?|integral(es)?|ecológic[oa]s?|temporada)$/i;
function schoolContinues(prevDish,s){return/^[a-záéíóúñ]/.test(s)||SCHOOL_TAIL_RE.test(s)||/\b(de|con|y|a|al|en|la|del|las|los)$/i.test(prevDish)}
function schoolIsDessert(x){return/\by pan( integral| blanco| s\/gluten| sin gluten)?$/i.test(x)||/^(pan|fruta|postre|l[aá]cteo|yogur\w*)( natural| de temporada| integral)?$/i.test(x)}
/* Cleans school text saved by older versions ("Lentejas + Stewed Lentils 1T + ..."): Spanish dishes only */
function cleanSchoolText(t){const raw=String(t||"").trim();if(!raw.includes("+"))return raw;const out=[];let prev=null;raw.split(/\s*\+\s*/).forEach(part=>{const c=schoolCleanDish(part);if(!c||/^[\d\sT\-]+$/.test(c)||/kcal|^al[eé]rgenos$|^\d{1,2}-[a-záéíóú]/i.test(c))return;let lang=SCHOOL_TAIL_RE.test(c)?prev:schoolLang(c);if(!lang||lang==="?")lang=prev==="es"?"en":"es";if(lang==="en"){prev="en";return}if(prev==="es"&&out.length&&schoolContinues(out[out.length-1],c))out[out.length-1]+=" "+c;else out.push(c);prev="es"});const main=out.filter(x=>!schoolIsDessert(x));return(main.length?main:out).join(" + ")||raw}
function parseSchoolGridPages(pages){
  const days={},holidays=new Set();let rawText="";
  const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:0};
  const cluster=(vals,tol)=>{const s=[...vals].sort((a,b)=>a-b),out=[];s.forEach(v=>{const last=out[out.length-1];if(last&&v-last.max<tol){last.vals.push(v);last.max=v}else out.push({vals:[v],max:v})});return out.map(c=>({v:median(c.vals),min:c.vals[0],max:c.max,n:c.vals.length}))};
  pages.forEach(rawItems=>{
    const items=rawItems.map(it=>{const t=it.transform||[1,0,0,1,0,0];const h=Math.hypot(t[2],t[3])||it.height||0;return{str:String(it.str||""),x0:t[4],x1:t[4]+(it.width||0),top:-t[5],h,angle:Math.atan2(t[1],t[0])}});
    rawText+=items.map(i=>i.str).join(" ")+"\n";
    const flat=items.filter(i=>Math.abs(i.angle)<0.15&&i.str.trim());
    // 1) Date badges: bare numbers 1..31 in the biggest font used by bare numbers (allergen codes are smaller)
    const nums=flat.filter(i=>/^\d{1,2}$/.test(i.str.trim())&&+i.str.trim()>=1&&+i.str.trim()<=31);
    if(nums.length<3)return;
    const maxH=Math.max(...nums.map(n=>n.h));
    let badges=nums.filter(n=>n.h>=maxH*0.85);
    // 2) Columns = clusters of badge x positions
    const cols=cluster(badges.map(b=>b.x0),25).map(c=>c.v);
    if(cols.length<3)return;
    const colGap=median(cols.slice(1).map((c,i)=>c-cols[i]));
    const colOf=x=>{if(x<cols[0]-colGap*0.15||x>cols[cols.length-1]+colGap*1.05)return-1;let ci=0;cols.forEach((c,i)=>{if(x>=c-colGap*0.15)ci=i});return ci};
    // 3) Rows = clusters of badge tops. A row may hold just 1-2 days (month start/end).
    const rowC=cluster(badges.map(b=>b.top),maxH*1.2);
    if(rowC.length<2&&badges.length<4)return;
    const rows=rowC.map(r=>r.v);
    const rowGap=rows.length>1?median(rows.slice(1).map((r,i)=>r-rows[i])):colGap;
    const lead=maxH*1.5; // dish text can start slightly above the badge baseline
    const rowOf=top=>{if(top<rows[0]-lead||top>rows[rows.length-1]+rowGap-lead)return-1;let ri=0;rows.forEach((r,i)=>{if(top>=r-lead)ri=i});return ri};
    const cellDate={};
    badges.forEach(b=>{const r=rowOf(b.top),c=colOf(b.x0);if(r>=0&&c>=0)cellDate[r+"_"+c]=+b.str.trim()});
    const badgeSet=new Set(badges);
    // 4) Assign every other text fragment to its cell
    const cells={};
    flat.forEach(i=>{
      if(badgeSet.has(i))return;
      const r=rowOf(i.top),c=colOf(i.x0);if(r<0||c<0)return;
      const d=cellDate[r+"_"+c];if(!d)return;
      (cells[d]=cells[d]||[]).push(i);
    });
    // 5) Inside each cell: rebuild lines, drop noise, keep Spanish dish names
    Object.entries(cells).forEach(([d,frags])=>{
      frags.sort((a,b)=>a.top-b.top||a.x0-b.x0);
      const lines=[];
      frags.forEach(f=>{const last=lines[lines.length-1];if(last&&Math.abs(f.top-last.top)<=Math.max(2,f.h*0.35)&&f.h>=last.h*0.8)last.parts.push(f);else if(last&&f.h<last.h*0.8&&Math.abs(f.top-last.top)<=last.h*0.6)last.parts.push(f);else lines.push({top:f.top,h:f.h,parts:[f]})});
      const texts=lines.map(l=>l.parts.sort((a,b)=>a.x0-b.x0).map(p=>p.str).join(" ").replace(/\s+/g," ").trim()).filter(Boolean);
      if(texts.some(t=>/festivo|holiday|no lectivo|vacaciones/i.test(t))){holidays.add(+d);return}
      const dishes=[];let prev=null;
      texts.forEach(t=>{
        if(/kcal|\blip:|\bprot:|\bhc:/i.test(t))return;
        if(/^(lunes|martes|mi[eé]rcoles|jueves|viernes)\b/i.test(t))return;
        const clean=schoolCleanDish(t);
        if(!clean||/^[\d\sT\-]+$/.test(clean)){return}
        let lang=SCHOOL_TAIL_RE.test(clean)?prev:schoolLang(clean);
        if(!lang||lang==="?")lang=prev==="es"?"en":"es";
        if(lang==="en"){prev="en";return}
        if(prev==="es"&&dishes.length&&schoolContinues(dishes[dishes.length-1],clean))dishes[dishes.length-1]+=" "+clean;
        else dishes.push(clean);
        prev="es";
      });
      // dessert/bread line ("Fruta y Pan", "Yogur Natural y Pan Integral") adds nothing to dinner planning
      const main=dishes.filter(x=>!schoolIsDessert(x));
      if(main.length)days[d]=main;
    });
  });
  return{days,holidays:[...holidays].sort((a,b)=>a-b),rawText};
}
async function extractSchoolGrid(file){const buf=await file.arrayBuffer();const pdf=await pdfjsLib.getDocument({data:buf}).promise;const pages=[];for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p);pages.push((await page.getTextContent()).items)}const r=parseSchoolGridPages(pages);const nums=Object.keys(r.days).map(Number);if(nums.length<3)return null;const det=detectSchoolMonthYear(r.rawText);const all=[...new Set([...nums,...r.holidays])].sort((a,b)=>a-b);let out=`Menú ${cap(det.month)} ${det.year}\n\n`;all.forEach(d=>{out+=`${d}: ${r.days[d]?r.days[d].join(" + "):"Festivo"}\n`});return{text:out.trim(),days:nums.length,holidays:r.holidays,label:`${cap(det.month)} ${det.year}`}}
async function extractPdfMenuGrid(file){const buf=await file.arrayBuffer();const pdf=await pdfjsLib.getDocument({data:buf}).promise;const byDate={};let allRawText="";for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p);const content=await page.getTextContent();const items=content.items.map(it=>{const x0=it.transform[4],y=it.transform[5],angle=Math.atan2(it.transform[1],it.transform[0]);return{str:it.str,x0,x1:x0+(it.width||0),top:-y,angle}});allRawText+=items.map(i=>i.str).join(" ")+"\n";const gridItems=items.filter(i=>Math.abs(i.angle)<0.15&&i.str.trim());const badgeItems=gridItems.filter(i=>/^\d{1,2}$/.test(i.str.trim()));if(badgeItems.length<3)continue;let rowTops=clusterVals(badgeItems.map(i=>i.top),8);const colAnchors=clusterVals(badgeItems.map(i=>i.x0),30);const nearestCol=x=>{let bi=0,bd=Infinity;colAnchors.forEach((c,i)=>{const d=Math.abs(c-x);if(d<bd){bd=d;bi=i}});return bi};const nearestRowIdx=(top,tops)=>{let bi=0,bd=Infinity;tops.forEach((r,i)=>{const d=Math.abs(r-top);if(d<bd){bd=d;bi=i}});return bi};const rowColSets=rowTops.map(()=>new Set());badgeItems.forEach(b=>{const r=nearestRowIdx(b.top,rowTops);rowColSets[r].add(nearestCol(b.x0))});rowTops=rowTops.filter((rt,i)=>rowColSets[i].size>=3);if(!rowTops.length)continue;const kcalTops=clusterVals(gridItems.filter(i=>/^kcal/i.test(i.str.trim())).map(i=>i.top),8);const maxValidTop=(kcalTops.length?Math.max(...kcalTops):Math.max(...rowTops))+40;const minValidTop=Math.min(...rowTops)-40;const rowOf=top=>{if(top<minValidTop||top>maxValidTop)return-1;for(let i=0;i<rowTops.length;i++){const lo=rowTops[i]-5,hi=i<kcalTops.length?kcalTops[i]+4:Infinity;if(top>=lo&&top<=hi)return i}let bi=0,bd=Infinity;rowTops.forEach((r,i)=>{const d=Math.abs(r-top);if(d<bd){bd=d;bi=i}});return bi};const strictRowOf=top=>{let bi=-1,bd=Infinity;rowTops.forEach((r,i)=>{const d=Math.abs(r-top);if(d<bd){bd=d;bi=i}});return bd<15?bi:-1};const gridDates={};badgeItems.forEach(b=>{const r=strictRowOf(b.top);if(r<0)return;gridDates[`${r}_${nearestCol(b.x0)}`]=parseInt(b.str.trim(),10)});const lineMap={};gridItems.forEach(i=>{const key=Math.round(i.top);(lineMap[key]=lineMap[key]||[]).push(i)});Object.keys(lineMap).forEach(key=>{const ws=lineMap[key].slice().sort((a,b)=>a.x0-b.x0);const segments=[[ws[0]]];for(let k=1;k<ws.length;k++){const prev=ws[k-1],cur=ws[k];if(cur.x0-prev.x1>15)segments.push([cur]);else segments[segments.length-1].push(cur)}const top=Number(key);const r=rowOf(top);if(r<0)return;segments.forEach(seg=>{const text=seg.map(s=>s.str).join(" ").trim();if(!text||/^\d{1,2}$/.test(text))return;if(/^kcal/i.test(text))return;if(/^(Lunes|Martes|Mi[ée]rcoles|Jueves|Viernes)[- ]/i.test(text))return;const c=nearestCol(seg[0].x0);const dateNum=gridDates[`${r}_${c}`];if(!dateNum)return;(byDate[dateNum]=byDate[dateNum]||[]).push(text)})})}const days=Object.keys(byDate).map(Number).sort((a,b)=>a-b);if(!days.length)return null;const detected=detectSchoolMonthYear(allRawText);let out=`Menú ${cap(detected.month)} ${detected.year}\n\n`;days.forEach(d=>{out+=`${d}: ${byDate[d].join(" + ")}\n`});return out.trim()}
async function extractPdfText(file){const buf=await file.arrayBuffer();const pdf=await pdfjsLib.getDocument({data:buf}).promise;let text="";for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p);const content=await page.getTextContent();let lastY=null,line="";const lines=[];content.items.forEach(item=>{const y=item.transform[5];if(lastY!==null&&Math.abs(y-lastY)>2){if(line.trim())lines.push(line.trim());line=""}line+=item.str+" ";lastY=y});if(line.trim())lines.push(line.trim());text+=lines.join("\n")+"\n"}return text.trim()}
function detectSchoolMonthYear(text){const lower=text.toLowerCase(),y=((lower.match(new RegExp("\\b(?:"+MONTHS.join("|")+")\\b\\s*(?:de\\s*)?(20\\d{2})"))||[])[1])||(lower.match(/20\d{2}/)||[])[0],year=y?Number(y):new Date().getFullYear(),near=lower.match(new RegExp("\\b("+MONTHS.join("|")+")\\b\\s*(?:de\\s*)?20\\d{2}")),mi=near?MONTHS.indexOf(near[1]):MONTHS.findIndex(m=>new RegExp("\\b"+m+"\\b").test(lower));if(mi>=0)return{month:MONTHS[mi],monthIndex:mi,year};return{month:MONTHS[currentWeekStart.getMonth()],monthIndex:currentWeekStart.getMonth(),year:currentWeekStart.getFullYear()}}
function parseSchoolLines(text,detected){const raw=text.split(/\n+/).map(x=>x.trim()).filter(x=>x&&x.length<600),parsedDays={},parsedByDate={};raw.forEach(line=>{const bareMatch=line.match(/^(\d{1,2})\s*[:\-]\s*(.+)$/);if(bareMatch){const dayNum=Number(bareMatch[1]),clean=bareMatch[2].trim(),y=detected?.year||currentWeekStart.getFullYear(),m=detected?.monthIndex;if(Number.isInteger(m)&&dayNum>0&&dayNum<=31){parsedByDate[`${y}-${pad(m+1)}-${pad(dayNum)}`]=clean;return}}const lower=line.toLowerCase(),idx=DAYS.findIndex(d=>lower.includes(d.toLowerCase()));if(idx<0)return;let clean=line.replace(new RegExp(DAYS[idx],"i"),"").replace(/^[:\-\s]+/,"").trim()||line;const dateMatch=clean.match(/^(\d{1,2})\s*[:\-]\s*(.+)$/);if(dateMatch){const dayNum=Number(dateMatch[1]);clean=dateMatch[2].trim();const y=detected?.year||currentWeekStart.getFullYear(),m=detected?.monthIndex; if(Number.isInteger(m)&&dayNum>0){parsedByDate[`${y}-${pad(m+1)}-${pad(dayNum)}`]=clean}}else if(!parsedDays[idx]){parsedDays[idx]=clean}if(!parsedDays[idx])parsedDays[idx]=clean});return{parsedDays,parsedByDate}}
