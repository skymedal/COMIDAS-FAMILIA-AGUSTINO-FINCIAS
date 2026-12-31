/* Comidas Familia v6 · interfaz
   Cambios frente a la beta:
   - Solo se dibuja la pestaña visible (antes, cada clic redibujaba las 7).
   - Un único gestor de clics con data-act, sin onclick con JSON incrustado.
   - «Deshacer» tras Cambiar, Generar, Borrar semana, quitar favoritos, platos, reglas…
   - Avisos discretos (toast) en lugar de ventanas alert().
   - Lista de la compra: marcas por semana, junta singular/plural y se puede enviar por WhatsApp.
   - Funciona sin conexión (service worker + caché de Firestore). */

const APP_VERSION = "6.3.0";
const firebaseConfig = {apiKey:"AIzaSyB3PyIAaXGufOTuUfPfpWrdDDK5LR2BR6Q",authDomain:"comidas-familia.firebaseapp.com",projectId:"comidas-familia",storageBucket:"comidas-familia.firebasestorage.app",messagingSenderId:"95918637849",appId:"1:95918637849:web:a6c16d29b02cddb7b1bb88"};
const TABS = ["menu","cole","compra","favoritos","platos","historial","reglas"];
const $id = i => document.getElementById(i);
const PUBLIC_URL = "https://skymedal.github.io/COMIDAS-FAMILIA-AGUSTINO-FINCIAS/v6/";
/* ¿Estamos dentro de la app de iOS (Capacitor)? */
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
function nativeAuth(){ const C = window.Capacitor; return C.Plugins.FirebaseAuthentication || (C.registerPlugin ? C.registerPlugin("FirebaseAuthentication") : null); }
let activeTab = "menu", DEMO = false, scrolledToToday = false;
let dishFilterSel = "all", editingDish = null;

/* ===== Avisos y deshacer ===== */
let toastTimer = null, toastUndoFn = null;
function toast(msg, undoFn){
  const t = $id("toast"); $id("toastText").textContent = plain(msg);
  toastUndoFn = undoFn || null;
  $id("toastUndo").classList.toggle("hidden", !undoFn);
  t.classList.remove("hidden"); t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, undoFn ? 7000 : 3200);
}
function hideToast(){ const t = $id("toast"); t.classList.remove("show"); setTimeout(() => t.classList.add("hidden"), 200); toastUndoFn = null; }
/* Ejecuta fn guardando antes una copia de esos datos; el aviso ofrece volver atrás. */
function undoable(names, msg, fn){
  const snap = snapshotKeys(names), prevWeek = key(currentWeekStart);
  const result = fn();
  if(result === false) return;
  toast(msg, () => { restoreKeys(snap); currentWeekStart = parseDate(prevWeek); render(); toast("Deshecho"); });
}

/* ===== Login y familias (igual que la beta, sin cambios de datos) ===== */
function randCode(n){const a="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",b=crypto.getRandomValues(new Uint8Array(n));return Array.from(b,x=>a[x%a.length]).join("")}
function gate(view){const g=$id("gate");if(!view){g.classList.add("hidden");document.body.classList.remove("gated");return}g.classList.remove("hidden");document.body.classList.add("gated");["gateLoading","gateLogin","gateFamily"].forEach(id=>$id(id).classList.toggle("hidden",id!=="gate"+cap(view)))}
function gateMsg(t,isErr){const el=$id("gateMsg");el.textContent=t||"";el.classList.toggle("err",!!isErr)}
function errText(e){const c=e&&e.code||"";if(c.includes("permission-denied"))return"No tienes permiso para esa familia.";if(c.includes("unavailable")||c.includes("network"))return"Sin conexión. Prueba de nuevo.";return(e&&e.message)||String(e)}
async function signInNative(){
  // Google no permite iniciar sesión en ventanas web dentro de apps: se usa el login nativo de iOS
  // y con su token se entra en Firebase (mismo usuario que en la web).
  gateMsg("Abriendo Google…");
  try{
    const r=await nativeAuth().signInWithGoogle({skipNativeAuth:true});
    const tok=r&&r.credential&&r.credential.idToken;
    if(!tok)throw new Error("Google no devolvió credenciales");
    await firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(tok,r.credential.accessToken||null));
    gateMsg("");
  }catch(e){const m=String(e&&e.message||e);if(/cancel/i.test(m)){gateMsg("");return}console.error(e);gateMsg("No se pudo entrar: "+errText(e),true)}
}
async function signOutAll(){try{if(NATIVE)await nativeAuth().signOut()}catch(e){console.warn(e)}await firebase.auth().signOut()}
async function signIn(){if(NATIVE)return signInNative();gateMsg("");const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:"select_account"});try{await firebase.auth().signInWithPopup(p)}catch(e){if(["auth/popup-blocked","auth/operation-not-supported-in-this-environment","auth/cancelled-popup-request"].includes(e.code)){try{await firebase.auth().signInWithRedirect(p)}catch(e2){gateMsg("No se pudo entrar: "+errText(e2),true)}}else if(e.code!=="auth/popup-closed-by-user")gateMsg("No se pudo entrar: "+errText(e),true)}}
function memberDoc(code){return{name:USER.displayName||"",email:USER.email||"",code,joinedAt:firebase.firestore.FieldValue.serverTimestamp()}}
function userDoc(fid){return{familyId:fid,email:USER.email||"",name:USER.displayName||""}}
async function onUser(user){
  if(DEMO) return;
  USER=user;stopCloudSync();FAMILY=null;
  if(!user){gate("login");return}
  gate("loading");gateMsg("");
  try{const u=await db.collection("users").doc(user.uid).get(),fid=u.exists&&u.data().familyId;if(fid){const f=await db.collection("families").doc(fid).get();if(f.exists){openFamily({id:fid,...f.data()});return}}}catch(e){console.error(e)}
  $id("gateHello").textContent=`Hola, ${String(user.displayName||user.email||"").split(" ")[0]}.`;gate("family")
}
function openFamily(f){FAMILY=f;useFamilyKeys(f.id);loadCurrentWeek();gate(null);renderFamilyPanel();showTab(tabFromHash(),true);if(!DEMO)startCloudSync(render)}
async function importOld(fid){const s=await db.collection("familia").doc("estado").get();if(!s.exists)return;const d=s.data();delete d.haJson;d.updatedAt=new Date().toISOString();d.importedFrom="familia/estado";await db.collection("families").doc(fid).collection("data").doc("state").set(d)}
async function createFamily(){const name=$id("familyNameInput").value.trim();if(!name){gateMsg("Ponle un nombre a tu familia.",true);return}const btn=$id("createFamilyBtn");btn.disabled=true;gateMsg("Creando tu familia…");const uid=USER.uid,ref=db.collection("families").doc(),code=randCode(6);try{await ref.set({name,joinCode:code,ownerUid:uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});await ref.collection("members").doc(uid).set(memberDoc(""));await db.collection("joinCodes").doc(code).set({familyId:ref.id});if($id("importOldChk").checked){gateMsg("Importando tus datos…");await importOld(ref.id)}await db.collection("users").doc(uid).set(userDoc(ref.id));gateMsg("");openFamily({id:ref.id,name,joinCode:code,ownerUid:uid})}catch(e){console.error(e);gateMsg("No se pudo crear: "+errText(e),true)}finally{btn.disabled=false}}
async function joinFamily(){const code=$id("joinCodeInput").value.toUpperCase().replace(/[^A-Z0-9]/g,"");if(code.length!==6){gateMsg("El código tiene 6 caracteres.",true);return}const btn=$id("joinFamilyBtn");btn.disabled=true;gateMsg("Buscando la familia…");try{const c=await db.collection("joinCodes").doc(code).get();if(!c.exists){gateMsg("Ese código no existe. Revísalo con quien te lo pasó.",true);return}const fid=c.data().familyId;await db.collection("families").doc(fid).collection("members").doc(USER.uid).set(memberDoc(code));await db.collection("users").doc(USER.uid).set(userDoc(fid));const f=await db.collection("families").doc(fid).get();gateMsg("");openFamily({id:fid,...f.data()})}catch(e){console.error(e);gateMsg("No se pudo unir: "+errText(e),true)}finally{btn.disabled=false}}
function appUrl(){return NATIVE||!/^https?:/.test(location.protocol)?PUBLIC_URL:location.origin+location.pathname}
async function shareOrCopy(text,btn,done){try{if(navigator.share){await navigator.share({text});return}await navigator.clipboard.writeText(text);const t=btn.textContent;btn.textContent=done;setTimeout(()=>btn.textContent=t,1800)}catch(e){if(e&&e.name==="AbortError")return;prompt("Copia este texto:",text)}}
function renderFamilyPanel(){
  if(!FAMILY)return;
  $id("famName").textContent=FAMILY.name||"Mi familia";$id("famCode").textContent=FAMILY.joinCode||"—";
  $id("whoami").textContent=DEMO?"Modo prueba: los datos solo se guardan en este dispositivo.":USER?(USER.email||USER.displayName||""):"";
  $id("demoTag").classList.toggle("hidden",!DEMO);
  if(DEMO){$id("famMembers").textContent="solo tú";$id("logoutBtn").textContent="Salir del modo prueba";return}
  $id("famMembers").textContent="…";
  db.collection("families").doc(FAMILY.id).collection("members").get().then(qs=>{$id("famMembers").textContent=qs.docs.map(d=>{const m=d.data();return String(m.name||m.email||"?").split(" ")[0]}).join(", ")||"—"}).catch(()=>{$id("famMembers").textContent="—"})
}
function openFeedback(){$id("fbStatus").textContent="";$id("fbText").value="";$id("feedbackDialog").showModal()}
async function sendFeedback(){const text=$id("fbText").value.trim();if(!text){$id("fbStatus").textContent="Escribe algo antes de enviar.";return}if(!USER||DEMO){$id("fbStatus").textContent="Tienes que haber entrado con Google.";return}const btn=$id("fbSendBtn");btn.disabled=true;$id("fbStatus").textContent="Enviando…";try{await db.collection("feedback").add({uid:USER.uid,email:USER.email||"",name:USER.displayName||"",familyId:FAMILY&&FAMILY.id||"",familyName:FAMILY&&FAMILY.name||"",type:$id("fbType").value,text:text.slice(0,4000),tab:activeTab,week:key(currentWeekStart),version:APP_VERSION,ua:navigator.userAgent.slice(0,300),createdAt:firebase.firestore.FieldValue.serverTimestamp()});$id("fbStatus").textContent="¡Gracias! Recibido.";setTimeout(()=>$id("feedbackDialog").close(),900)}catch(e){console.error(e);$id("fbStatus").textContent="No se pudo enviar: "+errText(e)}finally{btn.disabled=false}}
function startDemo(){DEMO=true;cloudReady=false;USER=null;setSyncStatus("💾 Guardado solo en este dispositivo","");try{localStorage.setItem("cf_demo","1")}catch(e){}openFamily({id:"demo",name:"Familia de prueba",joinCode:"DEMO00",ownerUid:""})}
function exitDemo(){DEMO=false;try{localStorage.removeItem("cf_demo")}catch(e){}location.href=appUrl()}

/* ===== Dibujo ===== */
function tabFromHash(){const h=location.hash.replace("#","");return TABS.includes(h)?h:"menu"}
function showTab(tab,skipHash){
  activeTab=TABS.includes(tab)?tab:"menu";
  document.querySelectorAll(".tab").forEach(b=>{const on=b.dataset.tab===activeTab;b.classList.toggle("active",on);b.setAttribute("aria-selected",on)});
  TABS.forEach(id=>$id(`tab-${id}`).classList.toggle("hidden",id!==activeTab));
  document.body.dataset.tab=activeTab;$id("moreBtn").classList.toggle("active",["favoritos","historial","reglas"].includes(activeTab));
  if(!skipHash)history.replaceState(null,"",activeTab==="menu"?location.pathname+location.search:"#"+activeTab);
  render();
}
function render(){
  if(!FAMILY)return;
  persistCurrentWeek();renderHeader();
  ({menu:renderWeek,cole:renderSchool,compra:renderShopping,favoritos:()=>{renderFavorites();renderRatings()},platos:renderDishes,historial:renderHistory,reglas:()=>{renderRules();renderRestrictions()}})[activeTab]();
}
function renderHeader(){
  const school=getSchool(),isCurrent=key(currentWeekStart)===key(monday(new Date()));
  $id("heroSubtitle").textContent=fmtRange(currentWeekStart);
  $id("currentWeekBtn2").classList.toggle("hidden",isCurrent);
  const has=!!getWeeks()[key(currentWeekStart)],inMenu=activeTab==="menu";
  $id("schoolBanner").classList.toggle("hidden",!!school||!inMenu||!Object.keys(getWeeks()).length);
  $id("toolbar").classList.toggle("hidden",!has||!inMenu);
  $id("generateBtn").textContent=has?"Regenerar":"Generar semana";
  renderDayStrip(has&&inMenu);
}
/* Tira de días del móvil: hoy en amarillo; al tocar un día, salta a él */
let stripIO=null;
function renderDayStrip(show){
  const el=$id("dayStrip");el.classList.toggle("hidden",!show);if(!show)return;
  const today=key(new Date());
  el.innerHTML=DAYS.map((d,i)=>{const dt=addDays(currentWeekStart,i),t=key(dt)===today;return`<button type="button" data-day="${i}" class="${t?"today":""}" aria-label="${esc(d)} ${dt.getDate()}${t?", hoy":""}"><span>${esc(d.slice(0,3))}</span><b>${dt.getDate()}</b></button>`}).join("");
}
function watchDays(){
  if(stripIO)stripIO.disconnect();
  stripIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)markDay(atEnd()?"day-4":e.target.id)}),{rootMargin:"-25% 0px -70% 0px"});
  document.querySelectorAll(".day-card").forEach(c=>stripIO.observe(c));
}
/* El viernes no llega arriba del todo: al final de la página se marca el último día */
window.addEventListener("scroll",()=>{if(activeTab==="menu"&&atEnd())markDay("day-4")},{passive:true});
function atEnd(){return scrollY>200&&innerHeight+scrollY>=document.documentElement.scrollHeight-4}
function markDay(id){document.querySelectorAll("#dayStrip button").forEach(b=>{const on="day-"+b.dataset.day===id;b.classList.toggle("here",on);if(on)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current")})}
const B=(act,args,label,{cls="",title="",pressed}={})=>`<button type="button" class="${cls}" data-act="${act}" ${Object.entries(args).map(([k,v])=>`data-${k}="${esc(v)}"`).join(" ")}${title?` title="${esc(title)}" aria-label="${esc(title)}"`:""}${pressed!==undefined?` aria-pressed="${!!pressed}"`:""}>${label}</button>`;
/* Cada comida enseña solo «Cambiar» y «⋯». Lo demás se despliega debajo; lo ya marcado se ve siempre como icono pequeño. */
let openMeal="";
function tasteButtons(a,m){
  const r=ratingOf(m),f=isFav(m);
  return B("fav",a,icon("heart")+"<span>Favorito</span>",{cls:"opt fav"+(f?" on":""),pressed:f})+B("rate",{...a,v:1},icon("thumbs-up")+"<span>Nos gusta</span>",{cls:"opt"+(r===1?" like-on":""),pressed:r===1})+B("rate",{...a,v:-1},icon("thumbs-down")+"<span>No nos gusta</span>",{cls:"opt"+(r===-1?" dislike-on":""),pressed:r===-1});
}
function mealMarks(d,t,lk){
  const ms=(d[t].parts||[]).length>1?d[t].parts:[d[t]],o=[];
  if(d[lk])o.push(["lock","Bloqueado",""]);if(ms.some(isFav))o.push(["heart","Favorito","fav"]);
  if(ms.some(m=>ratingOf(m)===1))o.push(["thumbs-up","Os gusta","ok"]);if(ms.some(m=>ratingOf(m)===-1))o.push(["thumbs-down","No os gusta","no"]);
  return o.map(([n,l,c])=>`<span class="mark ${c}" role="img" aria-label="${l}">${icon(n)}</span>`).join("");
}
function mealBlock(i,t,lk,d,extra){
  const id=i+t,open=openMeal===id,parts=(d[t].parts||[]).length>1?d[t].parts:null,q=t==="lunch"?"la comida":"la cena",dia=d.day.toLowerCase();
  const names=`<p class="meal">${dishHtml(d[t].name)}</p>`;
  const opts=!open?"":`<div class="meal-opts" id="opts-${id}">${parts?parts.map((p,k)=>`<p class="opt-name">${esc(p.name)}</p><div class="opt-row">${tasteButtons({i,t,k},p)}</div>`).join(""):`<div class="opt-row">${tasteButtons({i,t},d[t])}</div>`}<div class="opt-row last">${B("lock",{i,f:lk},icon(d[lk]?"lock":"lock-open")+`<span>${d[lk]?"Desbloquear":"Bloquear"}</span>`,{cls:"opt"+(d[lk]?" on":""),pressed:!!d[lk]})}${B("manual",{i,t},icon("pencil")+"<span>Elegir otro</span>",{cls:"opt"})}</div></div>`;
  return `<div class="meal-top"><div class="meal-names">${names}</div>${B("more",{id},icon("ellipsis"),{cls:"ico"+(open?" on":""),title:`Opciones de ${q} del ${dia}`}).replace("<button ",`<button aria-expanded="${open}" `)}</div><div class="meal-actions">${B("regen",{i,t},"Cambiar",{cls:"swap"}).replace("<button ",`<button aria-label="Cambiar ${q} del ${dia}" `)}<span class="marks">${mealMarks(d,t,lk)}</span></div>${opts}${extra}`;
}
/* Bienvenida: solo mientras la familia no tiene ninguna semana. Cada paso se marca solo, según los datos. */
function welcomeHtml(school){
  const r=getRestrictions(),step=(done,title,text,body)=>`<li class="${done?"done":""}"><span class="step-mark" aria-hidden="true">${done?icon("check"):""}</span><div><h3>${title}${done?' <span class="step-ok">Hecho</span>':""}</h3><p>${text}</p>${body}</div></li>`;
  return`<div class="panel welcome"><h2>Vuestra primera semana</h2><p class="muted">Los dos primeros pasos son opcionales. Puedes hacerlos ahora o más tarde.</p><ol class="steps">${step(!!school,"El menú del cole",school?`Cargado: ${esc(school.month)} de ${esc(school.year)}. Las cenas se cuadran con él.`:"Sube el PDF del comedor y las cenas se cuadran con lo que ya han comido.",school?"":B("obPdf",{},"Subir PDF del cole"))}${step(r.length>0,"Lo que no coméis","No saldrá en los menús automáticos. Si es por alergia, revisa siempre los ingredientes: la app solo busca la palabra.",`${r.length?`<div class="chips">${r.map((x,i)=>B("delRestriction",{i},esc(x)+icon("x"),{cls:"chip",title:"Quitar "+x})).join("")}</div>`:""}<div class="row"><input id="obRestriction" placeholder="Ej. pimiento" aria-label="Ingrediente que no coméis" autocomplete="off">${B("obAdd",{},"Añadir")}</div>`)}${step(false,"Generar la semana","Propone comida y cena de lunes a viernes. Luego puedes cambiar cualquier plato.",B("generate",{},"Generar semana",{cls:"primary"}))}</ol></div>`;
}
function renderWeek(){
  const weeks=getWeeks(),week=weeks[key(currentWeekStart)],school=getSchool();
  if(week&&week.days&&fixAdjacent(week.days,key(new Date())))setWeeks(weeks);
  $id("weekTitle").textContent=`Semana ${fmtRange(currentWeekStart)}`;
  $id("weekSubtitle").textContent=!week?"":school&&week.days.some(d=>schoolCellFor(d,school).dishes.length)?`Cenas cuadradas con el menú del cole de ${school.month}`:"Sin menú del cole: las cenas no se pueden cuadrar";
  document.querySelector(".col-heads").classList.toggle("hidden",!week);
  const box=$id("weekMenu");
  if(!week&&!Object.keys(getWeeks()).length){box.innerHTML=welcomeHtml(school);return}
  if(!week){box.innerHTML=`<div class="panel empty-state"><h2>Todavía no hay menú para esta semana</h2><p class="muted">La app propone comidas y cenas teniendo en cuenta lo que comen en el cole, vuestras reglas y lo que os gusta.</p><button class="primary" data-act="generate">Generar semana</button></div>`;return}
  const todayKey=key(new Date());
  box.innerHTML=week.days.map((d,i)=>{
    const dt=parseDate(d.date),isToday=d.date===todayKey,sc=schoolCellFor(d,school),liveNote=sc.off?null:sc.live?note(sc.tags,d.dinner,sc.dishes.join(" + ")):d.note;
    const nt=liveNote&&liveNote.text?`<p class="note ${esc(liveNote.class)}">${icon(liveNote.class==="ok"?"check":/^💡/u.test(liveNote.text)?"lightbulb":"triangle-alert")}<span>${esc(plain(liveNote.text))}</span></p>`:"";
    const meal=(t,label,who,lk,extra="")=>`<section class="meal-row ${t}"><h4 class="meal-label">${label} <span class="who">${who}</span></h4><div class="meal-body">${mealBlock(i,t,lk,d,extra)}</div></section>`;
    return`<article class="day-card ${isToday?'today':''} ${d.lockedDay?'locked':''}" id="day-${i}"><header class="day-head"><span class="day-num">${dt.getDate()}</span><div><h3 class="day-name">${esc(d.day)}</h3>${isToday?'<div class="today-flag">Hoy</div>':''}</div><div class="day-actions">${B("lock",{i,f:"lockedDay"},icon(d.lockedDay?"lock":"lock-open"),{cls:"ico"+(d.lockedDay?" on":""),title:d.lockedDay?"Desbloquear el día":"Bloquear el día entero",pressed:!!d.lockedDay})}</div></header><section class="cole${sc.off?" off":sc.dishes.length?"":" empty"}"${sc.off?' aria-hidden="true"':""}><h4 class="meal-label">Cole</h4><div>${sc.dishes.length?`<ul>${sc.dishes.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>${sc.tags.length?`<p class="tags">${esc(cap(sc.tags.join(", ")))}</p>`:""}`:`<p>${esc(sc.text)}</p>`}</div></section>${meal("lunch","Comida","adultos","lockedLunch")}${meal("dinner","Cena","familia","lockedDinner",nt)}</article>`;
  }).join("");
  watchDays();
  if(!scrolledToToday){scrolledToToday=true;if(matchMedia("(max-width:759px)").matches)setTimeout(()=>{const t=document.querySelector(".day-card.today:not(#day-0)");if(t&&activeTab==="menu")t.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})},150)}
}
function renderSchool(){const school=getSchool(),cur=$id("schoolCurrent"),prev=$id("schoolPreview");if(!school){cur.textContent="Sin menú cargado.";$id("schoolEdit").open=true;$id("clearSchoolBtn").classList.add("hidden");prev.textContent="Todavía no hay menú escolar cargado.";return}cur.textContent=`Cargado: ${school.month} de ${school.year}. Las cenas se cuadran con él.`;$id("clearSchoolBtn").classList.remove("hidden");const parsed=school.parsedDays||{},byDate=school.parsedByDate||{};prev.innerHTML=`<h3 class="first">Esta semana comen</h3>`+DAYS.map((d,i)=>{const dk=key(addDays(currentWeekStart,i));return`<div class="school-day"><strong>${d} ${fmtShort(addDays(currentWeekStart,i))}</strong><br>${esc(cleanSchoolText(byDate[dk]||parsed[i])||"Sin menú para este día")}</div>`}).join("")}
function renderHistory(){const weeks=Object.values(getWeeks()).filter(w=>w&&w.id).sort((a,b)=>b.id.localeCompare(a.id)),list=$id("historyList");if(!weeks.length){list.innerHTML=`<div class="muted">Todavía no hay semanas. Genera una en «Menú» y aparecerá aquí sola.</div>`;return}const next=addDays(currentWeekStart,7),nk=key(next),nowK=key(monday(new Date()));list.innerHTML=weeks.map(w=>`<article class="history-item"><div class="hist-top"><div><strong>${esc(w.range)}</strong>${w.id===nowK?'<span class="now">Esta semana</span>':""}</div>${B("goWeek",{id:w.id},"Ver")}</div><div class="seg" role="group" aria-label="Qué tal fue">${["⭐ Gustó mucho","😐 Regular","❌ No repetir"].map(s=>B("status",{id:w.id,s},plain(s),{cls:w.status===s?"on":"",pressed:w.status===s})).join("")}</div>${w.id===nk?"":B("dupFrom",{id:w.id},`Copiar a la semana del ${fmtShort(next)}`,{cls:"link"})}</article>`).join("")}

/* Lista de la compra: junta «huevo/huevos», marcas por semana y se puede enviar */
const SHOP_CATS=[["🥬 Verduras/fruta",/tomate(?! frito)|aguacate|verdura|brocoli|ensalada|calabacin|patata|zanahoria|gazpacho|espinaca|champinon|seta|esparrago|maiz|judias verdes|calabaza|pimiento|guisante|cebolla|limon|fruta|platano|manzana|naranja/],["🥩 Proteínas",/pollo|salmon|huevo|merluza|pavo|queso|gulas|alitas|atun|pescado|palometa|ternera|bacalao|gamba|marisco|jamon|chorizo|cerdo|carne|sardina|boqueron|solomillo|yogur|leche/],["🥖 Despensa",/arroz|pasta|pan|lenteja|tomate frito|noqui|garbanzo|alubia|fideo|espagueti|macarron|tortitas de trigo|caldo|aceite/],["❄️ Congelados",/pizza|rabas|nuggets|croqueta/]];
function shopKey(name){return normalize(name).split(/\s+/).map(w=>w.length>4&&/[^aeiou]es$/.test(w)&&!/(ces|ses)$/.test(w)?w.slice(0,-2):w.length>3&&w.endsWith("s")?w.slice(0,-1):w).join(" ")}
function buildShopping(week){
  const cats={};SHOP_CATS.forEach(([c])=>cats[c]={});cats["🧺 Otros"]={};if(!week)return cats;
  const add=item=>{const n=String(item||"").trim();if(!n)return;const k=shopKey(n),l=normalize(n),cat=(SHOP_CATS.find(([,re])=>re.test(l))||["🧺 Otros"])[0],cur=cats[cat][k];if(cur){cur.count++;if(n.length>cur.name.length)cur.name=n}else cats[cat][k]={name:n,count:1}};
  week.days.forEach(d=>[...((d.lunch&&d.lunch.items)||[]),...((d.dinner&&d.dinner.items)||[])].forEach(add));
  return cats;
}
function checkId(weekId,cat,k){return`${weekId}|${cat}:${k}`}
function renderShopping(){
  const week=getWeeks()[key(currentWeekStart)],box=$id("shoppingList");
  $id("shareListBtn").disabled=!week;$id("clearChecksBtn").disabled=!week;
  if(!week){box.innerHTML=`<div class="muted">Genera primero el menú de esta semana.</div>`;return}
  const data=buildShopping(week),checks=getChecks();let total=0,done=0;
  box.innerHTML=Object.entries(data).map(([cat,items])=>{const arr=Object.entries(items).sort((a,b)=>a[1].name.localeCompare(b[1].name,"es"));if(!arr.length)return"";return`<div class="shop-card"><h3>${esc(plain(cat))}</h3>${arr.map(([k,it])=>{const id=checkId(week.id,cat,k),on=!!checks[id];total++;if(on)done++;return`<label class="check${on?" done":""}"><input type="checkbox" data-check="${esc(id)}" ${on?"checked":""}> <span>${esc(it.name)}${it.count>1?` <span class="muted">×${it.count}</span>`:""}</span></label>`}).join("")}</div>`}).join("")||`<div class="muted">Sin ingredientes.</div>`;
  if(total)box.insertAdjacentHTML("afterbegin",`<div class="shop-progress" style="grid-column:1/-1"><div class="bar"><span style="width:${Math.round(done/total*100)}%"></span></div><span class="muted">${done} de ${total} en el carro</span></div>`);
}
function shoppingText(){const week=getWeeks()[key(currentWeekStart)];if(!week)return"";const data=buildShopping(week),checks=getChecks();let out=`🛒 Compra · semana ${week.range}\n`;Object.entries(data).forEach(([cat,items])=>{const left=Object.entries(items).filter(([k])=>!checks[checkId(week.id,cat,k)]).sort((x,y)=>x[1].name.localeCompare(y[1].name,"es"));if(!left.length)return;out+=`\n${cat}\n`+left.map(([,it])=>`• ${it.name}${it.count>1?` ×${it.count}`:""}`).join("\n")+"\n"});return out.trim()}
function pruneChecks(c){const limit=key(addDays(monday(new Date()),-35));Object.keys(c).forEach(k=>{const w=k.split("|")[0];if(k.includes("|")&&w<limit)delete c[k]});return c}

let dishSearchTimer=null;
function renderDishes(){const box=$id("dishList");const q=normalize($id("dishSearch").value),c=getCatalog();let list=c.filter(d=>dishFilterSel==="all"||d.when===dishFilterSel||d.when==="both");if(q)list=list.filter(d=>normalize(d.name+" "+(d.items||[]).join(" ")).includes(q));list.sort((a,b)=>((b.on!==false)-(a.on!==false))||a.name.localeCompare(b.name,"es"));document.querySelectorAll("#dishFilter button").forEach(b=>b.classList.toggle("on",b.dataset.f===dishFilterSel));$id("dishCount").textContent=`${c.filter(d=>d.on!==false).length} de ${c.length} activos`;box.innerHTML=list.length?list.map(d=>{const r=ratingOf(d),on=d.on!==false;return`<div class="dish${on?"":" dish-off"}">${B("editDish",{id:d.id},`<strong>${dishHtml(d.name)}${r===1?` <span class="rated ok">${icon("thumbs-up")}</span>`:r===-1?` <span class="rated no">${icon("thumbs-down")}</span>`:""}</strong><span>${esc([d.group==="rapida"?"Rápida":cap(d.group),WHEN_LABEL[d.when],d.easy?"fácil":""].filter(Boolean).join(" · "))}</span>`,{cls:"dish-edit"})}${B("toggleDish",{id:d.id},"<i></i>",{cls:"switch",title:(on?"Pausar ":"Activar ")+d.name}).replace("<button ",`<button role="switch" aria-checked="${on}" `)}</div>`}).join(""):`<div class="muted">No hay platos con ese filtro.</div>`}
/* Nombre en los dos formularios (plato nuevo y «Quiero comer»): un plato, o primero y segundo. Se guarda como «Primero + Segundo». */
const COURSE_FORMS={dish:{touched:false},manual:{touched:false}};
function groupOf(names){
  const g=t=>tagsFromText(t).find(x=>["pescado","carne","huevo","legumbre","pasta","arroz"].includes(x))||(/sopa|crema|pur[eé]|ensalada|verdura|gazpacho|menestra|pisto|br[oó]coli|calabac|jud[ií]as verdes/i.test(t)?"verdura":""),all=names.map(g).reverse();
  return all.find(x=>["pescado","carne","huevo"].includes(x))||all.find(Boolean)||"";
}
function setCourses(f,n){
  document.querySelectorAll(`#${f}Courses button`).forEach(b=>{const on=+b.dataset.n===n;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
  $id(f+"Second").classList.toggle("hidden",n!==2);
  $id(f+"NameLabel").textContent=n===2?"Primero":"Plato";
  $id(f+"Name").placeholder=n===2?"Ej. Crema de calabaza":"Ej. Pollo con ensalada";
}
function fillCourses(f,name,group){const c=courses(name);COURSE_FORMS[f].touched=!!group;$id(f+"Name").value=c[0]||"";$id(f+"Name2").value=c.slice(1).join(" + ");setCourses(f,c.length>1?2:1);if(group)$id(f+"Group").value=group}
function twoCourses(f){return!$id(f+"Second").classList.contains("hidden")}
/* Devuelve el nombre completo, o "" si falta algo (y lleva el cursor a lo que falta) */
function readCourses(f){
  const els=[$id(f+"Name"),...(twoCourses(f)?[$id(f+"Name2")]:[])],miss=els.find(e=>!e.value.trim());
  if(miss){miss.value="";miss.required=true;miss.reportValidity();miss.required=false;return""} // aviso del navegador: el nuestro queda detrás de la ventana
  const name=els.map(e=>e.value.trim()).join(" + ");
  return Object.keys(SIDE_NAMES).find(k=>SIDE_NAMES[k]===name)||name; // mismo plato: conserva el nombre guardado y sus votos
}
function wireCourses(f){
  const sug=()=>{if(COURSE_FORMS[f].touched)return;const g=groupOf(courses([$id(f+"Name").value,twoCourses(f)?$id(f+"Name2").value:""].join(" + ")));if(g)$id(f+"Group").value=g};
  $id(f+"Courses").onclick=e=>{const b=e.target.closest("[data-n]");if(!b)return;setCourses(f,+b.dataset.n);sug();$id(f+(b.dataset.n==="2"&&$id(f+"Name").value.trim()?"Name2":"Name")).focus()};
  $id(f+"Name").addEventListener("input",sug);$id(f+"Name2").addEventListener("input",sug);
  $id(f+"Group").addEventListener("change",()=>{COURSE_FORMS[f].touched=true});
}
function openDish(id){const d=id?getCatalog().find(x=>x.id===id):null;editingDish=d?d.id:null;$id("dishDlgTitle").textContent=d?"Editar plato":"Nuevo plato";fillCourses("dish",d?d.name:"",d?d.group:"");$id("dishWhen").value=d?d.when:(dishFilterSel==="all"?"dinner":dishFilterSel);if(!d)$id("dishGroup").value="carne";$id("dishItems").value=d?(d.items||[]).join(", "):"";$id("dishEasy").checked=d?!!d.easy:false;$id("dishDeleteBtn").style.display=d?"":"none";$id("dishDialog").showModal()}
function saveDish(){const name=readCourses("dish");if(!name)return;const c=getCatalog(),data={name,when:$id("dishWhen").value,group:$id("dishGroup").value,items:$id("dishItems").value.split(",").map(x=>x.trim()).filter(Boolean),easy:$id("dishEasy").checked},nid=dishId({name});if(c.some(x=>x.id!==editingDish&&dishId(x)===nid)){toast("Ya tenéis un plato con ese nombre.");return}if(editingDish){const d=c.find(x=>x.id===editingDish);if(d){const oldId=dishId(d);Object.assign(d,data);if(oldId!==nid){const r=getRatings();if(r[oldId]){r[nid]={...r[oldId],name};delete r[oldId];setRatings(r)}}}}else c.push({id:"u-"+Date.now().toString(36),...data,on:true});setCatalog(c);$id("dishDialog").close();toast(editingDish?"Plato guardado":"Plato añadido");render()}
function deleteDish(){if(!editingDish)return;const c=getCatalog(),d=c.find(x=>x.id===editingDish);if(!d)return;$id("dishDialog").close();undoable(["catalog"],`«${d.name}» borrado`,()=>{setCatalog(c.filter(x=>x.id!==editingDish));render()})}
function restoreCatalog(){const c=getCatalog(),have=new Set(c.map(dishId)),miss=baseCatalog().filter(d=>!have.has(dishId(d)));if(!miss.length){toast("Ya tenéis todos los platos base.");return}undoable(["catalog"],`Recuperados ${miss.length} platos base`,()=>{setCatalog(c.concat(miss));render()})}
function renderFavorites(){const favs=Object.values(getFavs()).filter(Boolean),box=$id("favoritesList");if(!favs.length){box.innerHTML=`<div class="muted">Todavía no hay favoritos. Pulsa el corazón en cualquier plato del menú.</div>`;return}box.innerHTML=favs.sort((a,b)=>String(a.name).localeCompare(b.name,"es")).map(f=>`<div class="fav-row"><div class="line"><div><strong>${dishHtml(f.name)}</strong><span class="muted">${esc(f.group==="rapida"?"Rápida":cap(f.group||"plato"))}</span></div>${B("useFav",{id:dishId(f)},"Usar")}${B("delFav",{id:dishId(f)},"Quitar",{cls:"danger"})}</div></div>`).join("")}
function renderRatings(){const box=$id("ratingsList");const all=Object.entries(getRatings()),row=([id,r])=>`<div class="fav-row"><div class="line"><div><strong>${dishHtml(r.name)}</strong></div>${B("delRating",{id},"Quitar",{cls:"danger"})}</div></div>`,likes=all.filter(([,r])=>r.v===1),dis=all.filter(([,r])=>r.v===-1);box.innerHTML=all.length?`${likes.length?`<h3>Nos gustan</h3>${likes.map(row).join("")}`:""}${dis.length?`<h3>No nos gustan</h3>${dis.map(row).join("")}`:""}`:`<div class="muted">Todavía no habéis valorado platos. Usa los pulgares junto a cada plato del menú.</div>`}
function renderRules(){$id("rulesList").innerHTML=getRules().map((rule,i)=>`<div class="rule-row"><div class="row space"><span>${esc(rule)}</span>${B("delRule",{i},"Borrar",{cls:"danger"})}</div></div>`).join("")}
function renderRestrictions(){const r=getRestrictions();$id("restrictionsList").innerHTML=r.length?r.map((ing,i)=>`<div class="rule-row"><div class="row space"><span>${esc(ing)}</span>${B("delRestriction",{i},"Borrar",{cls:"danger"})}</div></div>`).join(""):`<div class="muted">Sin restricciones activas.</div>`}
function openManual(i=0,t){ensureWeek();$id("manualDay").innerHTML=DAYS.map((d,j)=>`<option value="${j}">${d} ${fmtShort(addDays(currentWeekStart,j))}</option>`).join("");$id("manualDay").value=i;if(t)$id("manualType").value=t;fillCourses("manual","","");$id("manualGroup").value="carne";$id("manualDialog").showModal();setTimeout(()=>$id("manualName").focus(),50)}
function mealAt(i,t,k){const w=getWeeks()[key(currentWeekStart)],d=w&&w.days[+i],m=d&&d[t];if(!m)return null;return k!==undefined&&k!==""?(m.parts||[])[+k]||null:m}
function toggleFav(dish){const favs=getFavs(),id=dishId(dish);if(favs[id])delete favs[id];else favs[id]={...dish,id};setFavs(favs);render()}

/* ===== Acciones ===== */
const ACTIONS={
  obPdf(){showTab("cole");window.scrollTo(0,0);$id("schoolPdfInput").click()},
  obAdd(){const el=$id("obRestriction"),v=el.value.trim();if(!v){el.focus();return}addRestriction(v);const n=$id("obRestriction");if(n)n.focus()},
  generate(){const exists=!!getWeeks()[key(currentWeekStart)];if(!exists){generateWeek(false);toast("Semana generada");return}undoable(["weeks"],"Semana regenerada (lo bloqueado se mantiene)",()=>generateWeek(false))},
  regen({i,t}){const w=getWeeks()[key(currentWeekStart)],d=w&&w.days[+i];if(!d)return;if(d.lockedDay||d[t==="lunch"?"lockedLunch":"lockedDinner"]){toast("Está bloqueado. Desbloquéalo con el candado para cambiarlo.");return}const before=d[t].name;undoable(["weeks"],`Cambiado «${before}»`,()=>regenMeal(+i,t))},
  fav({i,t,k}){const m=mealAt(i,t,k);if(!m)return;const was=isFav(m);toggleFav(m);toast(was?"Quitado de favoritos":"❤️ Guardado en favoritos")},
  rate({i,t,k,v}){v=+v;const m=mealAt(i,t,k);if(!m)return;if(k!==undefined&&k!==""){setRating(m,v);render();return}const w=getWeeks()[key(currentWeekStart)],d=w.days[+i],locked=d.lockedDay||(t==="lunch"?d.lockedLunch:d.lockedDinner);if(v===-1&&ratingOf(m)!==-1&&!locked){undoable(["weeks","ratings"],`«${m.name}» no volverá a salir`,()=>{setRating(m,-1);regenMeal(+i,t)});return}setRating(m,v);render()},
  more({id}){openMeal=openMeal===id?"":id;renderWeek()},
  lock({i,f}){const weeks=getWeeks(),w=weeks[key(currentWeekStart)];if(!w)return;w.days[+i][f]=!w.days[+i][f];setWeeks(weeks);render()},
  manual({i,t}){openManual(+i,t)},
  goWeek({id}){currentWeekStart=parseDate(id);showTab("menu")},
  dupFrom({id}){const weeks=getWeeks(),src=weeks[id];if(!src)return;const next=addDays(currentWeekStart,7);undoable(["weeks"],`Copiada a la semana del ${fmtRange(next)}`,()=>{const copy=JSON.parse(JSON.stringify(src));copy.id=key(next);copy.range=fmtRange(next);copy.createdAt=new Date().toISOString();copy.days=copy.days.map((d,j)=>({...d,date:key(addDays(next,j))}));retargetWeek(copy);weeks[copy.id]=copy;setWeeks(weeks);currentWeekStart=next;showTab("menu")})},
  status({id,s}){const w=getWeeks();if(!w[id])return;w[id].status=w[id].status===s?"":s;setWeeks(w);render()},
  toggleDish({id}){const c=getCatalog(),d=c.find(x=>x.id===id);if(!d)return;d.on=d.on===false;setCatalog(c);render()},
  editDish({id}){openDish(id)},
  useFav({id}){const f=getFavs()[id];if(!f)return;openManual(0);fillCourses("manual",f.name,f.group&&f.group!=="pizza"?f.group:"rapida");$id("manualItems").value=(f.items||[]).join(", ")},
  delFav({id}){const f=getFavs();if(!f[id])return;const n=f[id].name;undoable(["favorites"],`«${n}» quitado de favoritos`,()=>{delete f[id];setFavs(f);render()})},
  delRating({id}){const r=getRatings();if(!r[id])return;undoable(["ratings"],"Valoración quitada",()=>{delete r[id];setRatings(r);render()})},
  delRule({i}){const r=getRules();undoable(["rules"],"Regla borrada",()=>{r.splice(+i,1);setRules(r);render()})},
  delRestriction({i}){const r=getRestrictions();undoable(["restrictions"],"Ingrediente permitido de nuevo",()=>{r.splice(+i,1);setRestrictions(r);render()})},
};
document.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b||b.disabled)return;const fn=ACTIONS[b.dataset.act];if(!fn)return;e.preventDefault();const sel="[data-act]"+Object.entries(b.dataset).filter(([k])=>k!=="act").map(([k,v])=>`[data-${k}="${CSS.escape(v)}"]`).join("");try{fn({...b.dataset});if(!b.isConnected&&!document.querySelector("dialog[open]")){const n=[...document.querySelectorAll(sel)].find(x=>x.dataset.act===b.dataset.act);if(n)n.focus({preventScroll:true})}}catch(err){console.error(err);toast("Algo ha fallado: "+err.message)}});

function addRestriction(v){const r=getRestrictions();if(!r.some(x=>normalize(x)===normalize(v)))r.push(v);setRestrictions(r);render();toast(`«${v}» ya no saldrá en los menús automáticos`)}
function saveManual(){
  ensureWeek();
  const i=+$id("manualDay").value,type=$id("manualType").value,name=readCourses("manual");
  if(!name)return;
  const group=$id("manualGroup").value,items=$id("manualItems").value.split(",").map(x=>x.trim()).filter(Boolean),pieces=courses(name),parts=pieces.map(x=>({name:x,group:groupOf([x])||group,items:[x]}));
  const dish=pieces.length>1?{name:pieces.join(" + "),group,items:items.length?items:pieces,manual:true,parts}:{name,group,items:items.length?items:pieces,manual:true};
  {const wm=manualWarning(i,type,dish);if(wm&&!confirm("⚠️ "+wm+"\n\n¿Seguro que quieres ponerlo?"))return}
  undoable(["weeks","favorites"],`«${dish.name}» puesto el ${DAYS[i].toLowerCase()}`,()=>{
    setMeal(i,type,dish);
    if($id("manualFav").checked&&!isFav(dish)){const f=getFavs();f[dishId(dish)]={...dish,id:dishId(dish)};setFavs(f)} // la beta lo quitaba si ya era favorito
    render();
  });
  $id("manualDialog").close();fillCourses("manual","","");$id("manualItems").value="";
}

async function onSchoolPdf(e){const file=e.target.files[0];if(!file)return;const status=$id("schoolPdfStatus");$id("schoolEdit").open=true;status.textContent=`Leyendo ${file.name}…`;try{if(!window.pdfjsLib)throw new Error("el lector de PDF no ha cargado; revisa la conexión");pdfjsLib.GlobalWorkerOptions.workerSrc=window.PDF_WORKER_SRC||"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";const grid=await extractSchoolGrid(file).catch(err=>{console.warn(err);return null});if(grid){$id("schoolText").value=grid.text;status.textContent=`Menú de ${grid.label}: ${grid.days} días leídos${grid.holidays.length?` · festivo${grid.holidays.length>1?"s":""}: ${grid.holidays.join(", ")}`:""}. Revisa el texto y pulsa «Guardar menú escolar».`;return}const gridText=await extractPdfMenuGrid(file);if(gridText){$id("schoolText").value=gridText;const numDays=(gridText.match(/^\d{1,2}:/gm)||[]).length;status.textContent=`Detecté una tabla-calendario con ${numDays} días. Revisa el texto y pulsa «Guardar menú escolar».`;return}const text=await extractPdfText(file);if(!text){status.textContent="No se pudo extraer texto de este PDF (puede ser una imagen escaneada). Prueba a pegar el texto a mano.";return}$id("schoolText").value=text;status.textContent="PDF leído. Revisa que cada día tenga su propia línea (ej. «Lunes 8: plato») antes de guardar."}catch(err){console.error(err);status.textContent="Error leyendo el PDF: "+err.message}e.target.value=""}
function saveSchoolMenu(){const text=$id("schoolText").value.trim();if(!text){toast("Pega primero el texto del menú escolar.");return}const d=detectSchoolMonthYear(text),parsed=parseSchoolLines(text,d);undoable(["school"],`Menú escolar guardado: ${cap(d.month)} ${d.year}`,()=>{setSchool({text,parsedDays:parsed.parsedDays,parsedByDate:parsed.parsedByDate,month:d.month,monthIndex:d.monthIndex,year:d.year,savedAt:new Date().toISOString()});if(!Object.keys(getWeeks()).length){showTab("menu");window.scrollTo(0,0)}else render()})}
const SAMPLE_SCHOOL=`Menú escolar junio 2026

Lunes 8: Lentejas con verduras + Revuelto de calabacín y queso

Martes 9: Paella con verduritas de la huerta y pollo + Palometa con tomate

Miércoles 10: Ensalada campera + Pollo en pepitoria

Jueves 11: Coditos a la napolitana con hierbas provenzales + Merluza a la gallega

Viernes 12: Gazpacho andaluz + Albóndigas de ternera a la jardinera

Lunes 15: Arroz con tomate confitado + Tortilla francesa de pavo

Martes 16: Sopa de fideos + Cocido vegetal

Miércoles 17: Ensalada de pasta + Merluza a la andaluza

Jueves 18: Crema de calabacín ecológica + Pollo asado en su jugo

Viernes 19: Ensalada campera + Pizza de jamón york y queso`;

/* ===== Arranque ===== */
function wire(){
  const on=(id,ev,fn)=>{const el=$id(id);if(el)el[ev]=fn};
  document.querySelectorAll(".tab").forEach(b=>{b.setAttribute("role","tab");b.onclick=()=>{showTab(b.dataset.tab);window.scrollTo(0,0)}});
  window.addEventListener("hashchange",()=>showTab(tabFromHash(),true));
  on("goColeBtn","onclick",()=>showTab("cole"));
  const moveWeek=n=>{currentWeekStart=addDays(currentWeekStart,n);render()};
  on("prevWeekBtn","onclick",()=>moveWeek(-7));on("nextWeekBtn","onclick",()=>moveWeek(7));
  on("currentWeekBtn2","onclick",()=>{currentWeekStart=monday(new Date());scrolledToToday=false;render()});
  document.addEventListener("keydown",e=>{if(document.querySelector("dialog[open]")||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!FAMILY)return;if(e.key==="ArrowLeft")moveWeek(-7);if(e.key==="ArrowRight")moveWeek(7)});
  on("generateBtn","onclick",()=>ACTIONS.generate());
  on("duplicateBtn","onclick",()=>{const src=getWeeks()[key(currentWeekStart)];if(!src){ACTIONS.generate();return}ACTIONS.dupFrom({id:src.id})});
  on("manualBtn","onclick",()=>openManual(0));
  on("manualCancelBtn","onclick",()=>$id("manualDialog").close());
  on("manualSaveBtn","onclick",saveManual);
  wireCourses("dish");wireCourses("manual");["manualName","manualName2"].forEach(n=>$id(n).addEventListener("keydown",e=>{if(e.key==="Enter")saveManual()}));
  on("printBtn","onclick",()=>exportWeekPdf().catch(e=>{console.error(e);toast("No se pudo crear el PDF: "+e.message)}));
  on("resetThisWeekBtn","onclick",()=>{if(!getWeeks()[key(currentWeekStart)]){toast("Esta semana no tiene menú.");return}undoable(["weeks"],"Semana borrada",()=>deleteWeek())});
  $id("shoppingList").addEventListener("change",e=>{const id=e.target.dataset&&e.target.dataset.check;if(!id)return;const c=pruneChecks(getChecks());if(e.target.checked)c[id]=true;else delete c[id];setChecks(c);renderShopping()});
  on("clearChecksBtn","onclick",()=>{const wk=key(currentWeekStart)+"|";undoable(["checks"],"Lista desmarcada",()=>{const c=getChecks();Object.keys(c).forEach(k=>{if(k.startsWith(wk)||!k.includes("|"))delete c[k]});setChecks(c);render()})});
  on("shareListBtn","onclick",e=>{const t=shoppingText();if(t)shareOrCopy(t,e.currentTarget,"¡Copiada!")});
  on("clearSchoolBtn","onclick",()=>{if(!getSchool()){toast("No hay menú escolar cargado.");return}undoable(["school"],"Menú escolar borrado",()=>{setSchool(null);render()})});
  on("uploadPdfBtn","onclick",()=>$id("schoolPdfInput").click());
  on("schoolPdfInput","onchange",onSchoolPdf);
  on("saveSchoolBtn","onclick",saveSchoolMenu);
  document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{$id("moreDialog").close();showTab(b.dataset.go);window.scrollTo(0,0)});
  on("moreBtn","onclick",()=>$id("moreDialog").showModal());
  $id("dayStrip").onclick=e=>{const b=e.target.closest("[data-day]"),c=b&&$id("day-"+b.dataset.day);if(c)c.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})};
  document.addEventListener("click",e=>{const m=$id("weekMore");if(m.open&&(!m.contains(e.target)||e.target.closest(".more-pop button")))m.open=false});
  document.addEventListener("keydown",e=>{const m=$id("weekMore");if(e.key==="Escape"&&m.open){m.open=false;m.querySelector("summary").focus()}});
  on("sampleJuneBtn","onclick",()=>{$id("schoolText").value=SAMPLE_SCHOOL});
  const addRule=()=>{const input=$id("newRuleInput"),v=input.value.trim();if(!v)return;const r=getRules();r.push(v);setRules(r);input.value="";render()};
  on("addRuleBtn","onclick",addRule);$id("newRuleInput").addEventListener("keydown",e=>{if(e.key==="Enter")addRule()});
  const addRes=()=>{const input=$id("newRestrictionInput"),v=input.value.trim();if(!v)return;input.value="";addRestriction(v)};
  on("addRestrictionBtn","onclick",addRes);$id("newRestrictionInput").addEventListener("keydown",e=>{if(e.key==="Enter")addRes()});
  on("restoreRulesBtn","onclick",()=>undoable(["rules"],"Reglas base restauradas",()=>{setRules([...BASE_RULES]);render()}));
  on("resetAllBtn","onclick",()=>{const who=DEMO?"de este dispositivo":"de toda la familia, en todos los móviles";if(!confirm(`¿Borrar todos los datos ${who}? Semanas, cole, favoritos, platos y reglas.`))return;if(!DEMO&&prompt("Escribe BORRAR para confirmar")!=="BORRAR")return;SYNCED.forEach(n=>writeKey(n,null));currentWeekStart=monday(new Date());render();toast("Datos borrados")});
  on("addDishBtn","onclick",()=>openDish(null));on("dishSaveBtn","onclick",saveDish);on("dishCancelBtn","onclick",()=>$id("dishDialog").close());on("dishDeleteBtn","onclick",deleteDish);on("restoreCatalogBtn","onclick",restoreCatalog);
  $id("weekMenu").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="obRestriction"){e.preventDefault();ACTIONS.obAdd()}});
  $id("dishSearch").oninput=()=>{clearTimeout(dishSearchTimer);dishSearchTimer=setTimeout(renderDishes,120)};
  document.querySelectorAll("#dishFilter button").forEach(b=>b.onclick=()=>{dishFilterSel=b.dataset.f;renderDishes()});
  on("toastUndo","onclick",()=>{const fn=toastUndoFn;hideToast();if(fn)fn()});
  on("googleBtn","onclick",signIn);on("demoBtn","onclick",startDemo);
  on("createFamilyBtn","onclick",createFamily);on("joinFamilyBtn","onclick",joinFamily);
  $id("joinCodeInput").onkeydown=e=>{if(e.key==="Enter")joinFamily()};$id("familyNameInput").onkeydown=e=>{if(e.key==="Enter")createFamily()};
  on("gateLogoutBtn","onclick",signOutAll);
  on("logoutBtn","onclick",()=>{if(DEMO){exitDemo();return}if(confirm("¿Cerrar sesión en este dispositivo?"))signOutAll()});
  on("copyCodeBtn","onclick",e=>{if(DEMO){toast("En modo prueba no se puede invitar. Entra con Google.");return}shareOrCopy(`Te invito a Comidas Familia 🍲\n1) Abre ${appUrl()}\n2) Entra con tu cuenta de Google\n3) Pulsa «Unirme» y escribe el código ${FAMILY.joinCode}`,e.currentTarget,"¡Copiada!")});
  on("feedbackBtn","onclick",()=>{if(DEMO){toast("Entra con Google para enviar sugerencias.");return}openFeedback()});
  on("fbCancelBtn","onclick",()=>$id("feedbackDialog").close());on("fbSendBtn","onclick",sendFeedback);
  document.querySelectorAll("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d)d.close()}));
  const v=$id("appVersion");if(v)v.textContent="Versión "+APP_VERSION;
}
function boot(){
  wire();
  if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(e=>console.warn("SW",e));
  let demoWanted=/[?&]demo=1/.test(location.search);try{demoWanted=demoWanted||localStorage.getItem("cf_demo")==="1"}catch(e){}
  if(demoWanted){startDemo();return}
  if(!window.firebase){gate("login");gateMsg("No se pudo conectar con la nube. Revisa la conexión o prueba sin cuenta.",true);return}
  try{
    firebase.initializeApp(firebaseConfig);db=firebase.firestore();
    if(location.hostname==="localhost"&&/[?&]emu=1/.test(location.search)){db.useEmulator("localhost",8080);firebase.auth().useEmulator("http://localhost:9099")}
    db.enablePersistence({synchronizeTabs:true}).catch(e=>console.info("Sin caché offline de Firestore:",e.code));
    cloudReady=true;
  }catch(e){console.error(e);gate("login");gateMsg("No se pudo conectar con la nube.",true);return}
  if(/[?&]importar=1/.test(location.search))$id("importOldRow").classList.remove("hidden");
  if(NATIVE){document.documentElement.classList.add("native");firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(e=>console.warn(e))}
  else firebase.auth().getRedirectResult().catch(e=>gateMsg("No se pudo entrar: "+errText(e),true));
  // Si la sesión tarda demasiado en comprobarse (mala cobertura), se enseña el botón de entrar
  setTimeout(()=>{if(!USER&&!FAMILY&&!DEMO&&!$id("gateLoading").classList.contains("hidden")){gate("login");gateMsg("La conexión va lenta. Si ya habías entrado, espera un momento.")}},12000);
  firebase.auth().onAuthStateChanged(onUser);
}
boot();
