/* Comidas Familia v6 · utilidades de fechas y texto */
function pad(n){return String(n).padStart(2,"0")}function key(d){return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}function parseDate(s){if(!s)return null;const[y,m,d]=s.split("-").map(Number);return y?new Date(y,m-1,d):null}function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);x.setHours(0,0,0,0);return x}function monday(d){const x=new Date(d),day=x.getDay(),diff=day===0?-6:1-day;x.setDate(x.getDate()+diff);x.setHours(0,0,0,0);return x}function nextPlanningMonday(d=new Date()){return addDays(monday(d),7)}function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):""}function fmtRange(start){const end=addDays(start,4);if(start.getMonth()===end.getMonth()&&start.getFullYear()===end.getFullYear())return`${start.getDate()} al ${end.getDate()} de ${MONTHS[start.getMonth()]} ${start.getFullYear()}`;if(start.getFullYear()===end.getFullYear())return`${start.getDate()} de ${MONTHS[start.getMonth()]} al ${end.getDate()} de ${MONTHS[end.getMonth()]} ${start.getFullYear()}`;return`${start.getDate()} de ${MONTHS[start.getMonth()]} ${start.getFullYear()} al ${end.getDate()} de ${MONTHS[end.getMonth()]} ${end.getFullYear()}`}function fmtShort(d){return`${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}`}
function normalize(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim()}
function esc(s){return String(s||"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]))}function dishId(d){return(d?.name||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)}
function dishAllowed(dish,banned){if(!banned||!banned.length)return true;const text=normalize((dish?.name||"")+" "+(dish?.items||[]).join(" "));return!banned.some(b=>b&&text.includes(normalize(b)))}

/* Icono del dibujo incluido en index.html, y texto sin el emoji del principio (el motor los sigue escribiendo) */
function icon(n){return`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`}
function plain(s){return String(s||"").replace(/^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+/u,"")}

/* Un solo criterio para los nombres: « + » separa primero y segundo; la guarnición va con «con» y es el mismo plato.
   Tres platos base usaban « + » para la guarnición: se enseñan con «con» sin tocar lo que ya hay guardado. */
const SIDE_NAMES={"Merluza o pescado blanco + calabacín":"Merluza o pescado blanco con calabacín","Gulas con huevo + ensalada rápida":"Gulas con huevo y ensalada rápida","Crema de verduras + queso":"Crema de verduras con queso"};
function courses(name){return String(SIDE_NAMES[name]||name||"").split("+").map(x=>x.trim()).filter(Boolean).map(x=>x.charAt(0).toUpperCase()+x.slice(1))}
function dishHtml(name){const c=courses(name);return c.length>1?c.map((x,k)=>`<span class="course"><span class="part-n">${k+1}º</span>${esc(x)}</span>`).join(""):esc(c[0]||"")}
